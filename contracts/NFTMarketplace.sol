// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title NFTMarketplace
 * @dev Marketplace pour acheter/vendre des NFTs ERC-721 et ERC-1155 avec des tokens ERC-20
 */
contract NFTMarketplace is ReentrancyGuard, Ownable {
    IERC20 public paymentToken;
    
    uint256 public platformFee = 250; // 2.5% (base 10000)
    uint256 private _listingIdCounter;
    
    struct Listing721 {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 price;
        bool active;
    }
    
    struct Listing1155 {
        address seller;
        address nftContract;
        uint256 tokenId;
        uint256 amount;
        uint256 pricePerUnit;
        bool active;
    }
    
    // Mapping listingId => Listing
    mapping(uint256 => Listing721) public listings721;
    mapping(uint256 => Listing1155) public listings1155;
    
    event NFT721Listed(
        uint256 indexed listingId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 price
    );
    
    event NFT1155Listed(
        uint256 indexed listingId,
        address indexed seller,
        address indexed nftContract,
        uint256 tokenId,
        uint256 amount,
        uint256 pricePerUnit
    );
    
    event NFT721Sold(
        uint256 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 price
    );
    
    event NFT1155Sold(
        uint256 indexed listingId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 totalPrice
    );
    
    event ListingCancelled(uint256 indexed listingId, address indexed seller);
    event PlatformFeeUpdated(uint256 oldFee, uint256 newFee);
    
    constructor(address _paymentToken) Ownable(msg.sender) {
        require(_paymentToken != address(0), "Invalid payment token address");
        paymentToken = IERC20(_paymentToken);
    }
    
    /**
     * @dev Liste un NFT ERC-721 à vendre
     */
    function listNFT721(
        address nftContract,
        uint256 tokenId,
        uint256 price
    ) external nonReentrant returns (uint256) {
        require(price > 0, "Price must be greater than 0");
        require(nftContract != address(0), "Invalid NFT contract address");
        
        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "You don't own this NFT");
        require(
            nft.getApproved(tokenId) == address(this) || 
            nft.isApprovedForAll(msg.sender, address(this)),
            "Marketplace not approved"
        );
        
        uint256 listingId = _listingIdCounter++;
        
        listings721[listingId] = Listing721({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            price: price,
            active: true
        });
        
        emit NFT721Listed(listingId, msg.sender, nftContract, tokenId, price);
        
        return listingId;
    }
    
    /**
     * @dev Liste un NFT ERC-1155 à vendre
     */
    function listNFT1155(
        address nftContract,
        uint256 tokenId,
        uint256 amount,
        uint256 pricePerUnit
    ) external nonReentrant returns (uint256) {
        require(amount > 0, "Amount must be greater than 0");
        require(pricePerUnit > 0, "Price must be greater than 0");
        require(nftContract != address(0), "Invalid NFT contract address");
        
        IERC1155 nft = IERC1155(nftContract);
        require(nft.balanceOf(msg.sender, tokenId) >= amount, "Insufficient NFT balance");
        require(
            nft.isApprovedForAll(msg.sender, address(this)),
            "Marketplace not approved"
        );
        
        uint256 listingId = _listingIdCounter++;
        
        listings1155[listingId] = Listing1155({
            seller: msg.sender,
            nftContract: nftContract,
            tokenId: tokenId,
            amount: amount,
            pricePerUnit: pricePerUnit,
            active: true
        });
        
        emit NFT1155Listed(listingId, msg.sender, nftContract, tokenId, amount, pricePerUnit);
        
        return listingId;
    }
    
    /**
     * @dev Achète un NFT ERC-721 listé
     */
    function buyNFT721(uint256 listingId) external nonReentrant {
        Listing721 storage listing = listings721[listingId];
        require(listing.active, "Listing not active");
        require(listing.seller != msg.sender, "Cannot buy your own NFT");
        
        IERC721 nft = IERC721(listing.nftContract);
        require(nft.ownerOf(listing.tokenId) == listing.seller, "Seller no longer owns NFT");
        
        uint256 platformCut = (listing.price * platformFee) / 10000;
        uint256 sellerAmount = listing.price - platformCut;
        
        // Transfer payment tokens
        require(
            paymentToken.transferFrom(msg.sender, listing.seller, sellerAmount),
            "Payment transfer to seller failed"
        );
        
        if (platformCut > 0) {
            require(
                paymentToken.transferFrom(msg.sender, owner(), platformCut),
                "Platform fee transfer failed"
            );
        }
        
        // Transfer NFT
        nft.safeTransferFrom(listing.seller, msg.sender, listing.tokenId);
        
        listing.active = false;
        
        emit NFT721Sold(listingId, msg.sender, listing.seller, listing.price);
    }
    
    /**
     * @dev Achète un NFT ERC-1155 listé (ou une partie)
     */
    function buyNFT1155(uint256 listingId, uint256 amount) external nonReentrant {
        Listing1155 storage listing = listings1155[listingId];
        require(listing.active, "Listing not active");
        require(listing.seller != msg.sender, "Cannot buy your own NFT");
        require(amount > 0 && amount <= listing.amount, "Invalid amount");
        
        IERC1155 nft = IERC1155(listing.nftContract);
        require(
            nft.balanceOf(listing.seller, listing.tokenId) >= amount,
            "Seller has insufficient NFT balance"
        );
        
        uint256 totalPrice = listing.pricePerUnit * amount;
        uint256 platformCut = (totalPrice * platformFee) / 10000;
        uint256 sellerAmount = totalPrice - platformCut;
        
        // Transfer payment tokens
        require(
            paymentToken.transferFrom(msg.sender, listing.seller, sellerAmount),
            "Payment transfer to seller failed"
        );
        
        if (platformCut > 0) {
            require(
                paymentToken.transferFrom(msg.sender, owner(), platformCut),
                "Platform fee transfer failed"
            );
        }
        
        // Transfer NFT
        nft.safeTransferFrom(listing.seller, msg.sender, listing.tokenId, amount, "");
        
        listing.amount -= amount;
        if (listing.amount == 0) {
            listing.active = false;
        }
        
        emit NFT1155Sold(listingId, msg.sender, listing.seller, amount, totalPrice);
    }
    
    /**
     * @dev Annule un listing ERC-721
     */
    function cancelListing721(uint256 listingId) external nonReentrant {
        Listing721 storage listing = listings721[listingId];
        require(listing.active, "Listing not active");
        require(listing.seller == msg.sender, "Not the seller");
        
        listing.active = false;
        
        emit ListingCancelled(listingId, msg.sender);
    }
    
    /**
     * @dev Annule un listing ERC-1155
     */
    function cancelListing1155(uint256 listingId) external nonReentrant {
        Listing1155 storage listing = listings1155[listingId];
        require(listing.active, "Listing not active");
        require(listing.seller == msg.sender, "Not the seller");
        
        listing.active = false;
        
        emit ListingCancelled(listingId, msg.sender);
    }
    
    /**
     * @dev Modifie les frais de plateforme (owner only)
     */
    function setPlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= 1000, "Fee too high"); // Max 10%
        uint256 oldFee = platformFee;
        platformFee = newFee;
        emit PlatformFeeUpdated(oldFee, newFee);
    }
    
    /**
     * @dev Retourne les détails d'un listing ERC-721
     */
    function getListing721(uint256 listingId) external view returns (Listing721 memory) {
        return listings721[listingId];
    }
    
    /**
     * @dev Retourne les détails d'un listing ERC-1155
     */
    function getListing1155(uint256 listingId) external view returns (Listing1155 memory) {
        return listings1155[listingId];
    }
    
    /**
     * @dev Retourne le nombre total de listings créés
     */
    function totalListings() external view returns (uint256) {
        return _listingIdCounter;
    }
}
