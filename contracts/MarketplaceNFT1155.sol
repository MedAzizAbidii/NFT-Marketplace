// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MarketplaceNFT1155
 * @dev NFT ERC-1155 pour objets multiples/semi-fongibles
 */
contract MarketplaceNFT1155 is ERC1155, Ownable, ReentrancyGuard {
    uint256 private _tokenIdCounter;
    
    uint256 public mintPrice = 0.005 ether;
    
    // Mapping pour stocker les URIs de chaque token
    mapping(uint256 => string) private _tokenURIs;
    // Mapping pour stocker le supply maximal de chaque token
    mapping(uint256 => uint256) public maxSupply;
    // Mapping pour stocker le supply actuel de chaque token
    mapping(uint256 => uint256) public currentSupply;
    
    event NFT1155Minted(address indexed to, uint256 indexed tokenId, uint256 amount, string tokenURI);
    event NFT1155Transferred(address indexed from, address indexed to, uint256 indexed tokenId, uint256 amount);
    event MintPriceUpdated(uint256 oldPrice, uint256 newPrice);
    event TokenCreated(uint256 indexed tokenId, uint256 maxSupply, string tokenURI);
    
    constructor() ERC1155("") Ownable(msg.sender) {
        _tokenIdCounter = 1;
    }
    
    /**
     * @dev Crée un nouveau type de token
     */
    function createToken(string memory tokenURI, uint256 _maxSupply) external onlyOwner returns (uint256) {
        require(bytes(tokenURI).length > 0, "Token URI cannot be empty");
        require(_maxSupply > 0, "Max supply must be greater than 0");
        
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;
        
        _tokenURIs[tokenId] = tokenURI;
        maxSupply[tokenId] = _maxSupply;
        currentSupply[tokenId] = 0;
        
        emit TokenCreated(tokenId, _maxSupply, tokenURI);
        
        return tokenId;
    }
    
    /**
     * @dev Mint des tokens existants
     */
    function mint(uint256 tokenId, uint256 amount) external payable nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(bytes(_tokenURIs[tokenId]).length > 0, "Token does not exist");
        require(currentSupply[tokenId] + amount <= maxSupply[tokenId], "Exceeds max supply");
        require(msg.value >= mintPrice * amount, "Insufficient payment");
        
        currentSupply[tokenId] += amount;
        _mint(msg.sender, tokenId, amount, "");
        
        emit NFT1155Minted(msg.sender, tokenId, amount, _tokenURIs[tokenId]);
        
        // Refund excess payment
        uint256 requiredPayment = mintPrice * amount;
        if (msg.value > requiredPayment) {
            (bool success, ) = payable(msg.sender).call{value: msg.value - requiredPayment}("");
            require(success, "Refund failed");
        }
    }
    
    /**
     * @dev Permet au propriétaire de mint gratuitement
     */
    function ownerMint(address to, uint256 tokenId, uint256 amount) external onlyOwner {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        require(bytes(_tokenURIs[tokenId]).length > 0, "Token does not exist");
        require(currentSupply[tokenId] + amount <= maxSupply[tokenId], "Exceeds max supply");
        
        currentSupply[tokenId] += amount;
        _mint(to, tokenId, amount, "");
        
        emit NFT1155Minted(to, tokenId, amount, _tokenURIs[tokenId]);
    }
    
    /**
     * @dev Batch mint de plusieurs tokens
     */
    function mintBatch(uint256[] memory tokenIds, uint256[] memory amounts) external payable nonReentrant {
        require(tokenIds.length == amounts.length, "Arrays length mismatch");
        require(tokenIds.length > 0, "Empty arrays");
        
        uint256 totalCost = 0;
        for (uint256 i = 0; i < tokenIds.length; i++) {
            require(bytes(_tokenURIs[tokenIds[i]]).length > 0, "Token does not exist");
            require(currentSupply[tokenIds[i]] + amounts[i] <= maxSupply[tokenIds[i]], "Exceeds max supply");
            totalCost += mintPrice * amounts[i];
            currentSupply[tokenIds[i]] += amounts[i];
        }
        
        require(msg.value >= totalCost, "Insufficient payment");
        
        _mintBatch(msg.sender, tokenIds, amounts, "");
        
        // Refund excess payment
        if (msg.value > totalCost) {
            (bool success, ) = payable(msg.sender).call{value: msg.value - totalCost}("");
            require(success, "Refund failed");
        }
    }
    
    /**
     * @dev Retourne l'URI d'un token
     */
    function uri(uint256 tokenId) public view override returns (string memory) {
        return _tokenURIs[tokenId];
    }
    
    /**
     * @dev Modifie le prix de mint
     */
    function setMintPrice(uint256 newPrice) external onlyOwner {
        uint256 oldPrice = mintPrice;
        mintPrice = newPrice;
        emit MintPriceUpdated(oldPrice, newPrice);
    }
    
    /**
     * @dev Retourne le nombre total de types de tokens créés
     */
    function totalTokenTypes() external view returns (uint256) {
        return _tokenIdCounter - 1;
    }
    
    /**
     * @dev Permet au propriétaire de retirer les ETH
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No ETH to withdraw");
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
}
