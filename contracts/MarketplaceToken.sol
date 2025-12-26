// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title MarketplaceToken
 * @dev ERC20 token pour la monnaie interne de la marketplace
 */
contract MarketplaceToken is ERC20, Ownable, ReentrancyGuard {
    uint256 public constant INITIAL_SUPPLY = 1000000 * 10**18; // 1 million tokens
    uint256 public constant MINT_PRICE = 0.001 ether; // Prix pour mint 1 token
    
    event TokensMinted(address indexed to, uint256 amount, uint256 ethPaid);
    event TokensBurned(address indexed from, uint256 amount);
    
    constructor() ERC20("Marketplace Token", "MTKN") Ownable(msg.sender) {
        _mint(msg.sender, INITIAL_SUPPLY);
    }
    
    /**
     * @dev Permet aux utilisateurs de mint des tokens en payant en ETH
     */
    function mintTokens(uint256 amount) external payable nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        uint256 requiredEth = (amount * MINT_PRICE) / 10**18;
        require(msg.value >= requiredEth, "Insufficient ETH sent");
        
        _mint(msg.sender, amount);
        emit TokensMinted(msg.sender, amount, msg.value);
        
        // Refund excess ETH
        if (msg.value > requiredEth) {
            (bool success, ) = payable(msg.sender).call{value: msg.value - requiredEth}("");
            require(success, "Refund failed");
        }
    }
    
    /**
     * @dev Permet de brûler des tokens
     */
    function burn(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        _burn(msg.sender, amount);
        emit TokensBurned(msg.sender, amount);
    }
    
    /**
     * @dev Permet au propriétaire de retirer les ETH du contrat
     */
    function withdraw() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No ETH to withdraw");
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * @dev Permet au propriétaire de mint des tokens gratuitement
     */
    function ownerMint(address to, uint256 amount) external onlyOwner {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        _mint(to, amount);
    }
}
