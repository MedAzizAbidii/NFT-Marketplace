import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';
import { useWeb3 } from '../context/Web3Context';
import NFTMarketplaceABI from '../contracts/NFTMarketplace.json';
import MarketplaceNFT721ABI from '../contracts/MarketplaceNFT721.json';
import MarketplaceNFT1155ABI from '../contracts/MarketplaceNFT1155.json';
import './Home.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Home() {
  const { account, isConnected, connectWallet, chainId, provider, contracts } = useWeb3();
  const [stats, setStats] = useState({
    totalNFTs: 0,
    totalListings: 0,
    totalVolume: 0,
    activeUsers: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    if (isConnected && provider) {
      loadStats();
      loadRecentActivity();
    }
  }, [isConnected, provider, contracts]);

  const loadStats = async () => {
    try {
      if (!provider || !contracts.nft721 || !contracts.nft1155) return;

      const nft721Contract = new ethers.Contract(contracts.nft721, MarketplaceNFT721ABI.abi, provider);
      const nft1155Contract = new ethers.Contract(contracts.nft1155, MarketplaceNFT1155ABI.abi, provider);

      const totalSupply721 = await nft721Contract.totalSupply();
      const totalTypes1155 = await nft1155Contract.totalTokenTypes();

      const listingsResponse = await axios.get(`${API_URL}/marketplace/listings`);
      const activeListings = listingsResponse.data.success ? listingsResponse.data.listings.length : 0;

      setStats({
        totalNFTs: Number(totalSupply721) + Number(totalTypes1155),
        totalListings: activeListings,
        totalVolume: activeListings * 0.5, // Placeholder
        activeUsers: Math.min(5, activeListings + 1) // Placeholder
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRecentActivity = async () => {
    try {
      const response = await axios.get(`${API_URL}/marketplace/listings`);
      if (response.data.success) {
        setRecentActivity(response.data.listings.slice(0, 5));
      }
    } catch (error) {
      console.error('Error loading recent activity:', error);
    }
  };

  const getNetworkName = (chainId) => {
    const networks = {
      1: 'Ethereum Mainnet',
      5: 'Goerli Testnet',
      11155111: 'Sepolia Testnet',
      1337: 'Localhost',
      31337: 'Hardhat Network'
    };
    return networks[chainId] || 'Unknown Network';
  };

  return (
    <div className="home">
      <div className="container">
        <div className="page-header">
          <h1>🎨 Welcome to NFT Marketplace</h1>
          <p>Mint, buy, and sell NFTs using ERC-20 tokens</p>
        </div>

        {!isConnected ? (
          <div className="card connect-card">
            <h2>Connect Your Wallet</h2>
            <p>Connect your MetaMask wallet to start using the marketplace</p>
            <button className="btn btn-primary" onClick={connectWallet}>
              Connect MetaMask
            </button>
          </div>
        ) : (
          <div className="wallet-info">
            <h3>✅ Wallet Connected</h3>
            <p><strong>Address:</strong> {account}</p>
            <p><strong>Network:</strong> {getNetworkName(chainId)}</p>
          </div>
        )}

        {/* Statistics Dashboard */}
        <div className="stats-dashboard">
          <h2 className="stats-title">📊 Marketplace Statistics</h2>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🎨</div>
              <div className="stat-number">{stats.totalNFTs}</div>
              <div className="stat-label">Total NFTs Minted</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🏷️</div>
              <div className="stat-number">{stats.totalListings}</div>
              <div className="stat-label">Active Listings</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">💎</div>
              <div className="stat-number">{stats.totalVolume.toFixed(1)}</div>
              <div className="stat-label">Total Volume (MTKN)</div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">👥</div>
              <div className="stat-number">{stats.activeUsers}</div>
              <div className="stat-label">Active Users</div>
            </div>
          </div>
        </div>

        {/* Recent Activity Feed */}
        {recentActivity.length > 0 && (
          <div className="activity-feed">
            <h2 className="activity-title">⚡ Recent Activity</h2>
            <div className="activity-list">
              {recentActivity.map((activity, index) => (
                <div key={index} className="activity-item">
                  <div className="activity-icon">📝</div>
                  <div className="activity-details">
                    <div className="activity-text">
                      <span className="activity-type">{activity.tokenType}</span> Token #{activity.tokenId} listed for <span className="activity-price">{activity.price} MTKN</span>
                    </div>
                    <div className="activity-seller">
                      by {activity.seller.substring(0, 6)}...{activity.seller.substring(38)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">🪙</div>
            <h3>ERC-20 Tokens</h3>
            <p>Mint marketplace tokens to buy and sell NFTs</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🖼️</div>
            <h3>ERC-721 NFTs</h3>
            <p>Create unique, one-of-a-kind digital collectibles</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🎮</div>
            <h3>ERC-1155 NFTs</h3>
            <p>Mint multiple editions of semi-fungible tokens</p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">🛒</div>
            <h3>Marketplace</h3>
            <p>Buy and sell NFTs using ERC-20 tokens</p>
          </div>
        </div>

        <div className="card how-it-works">
          <h2>How It Works</h2>
          <ol>
            <li>Connect your MetaMask wallet</li>
            <li>Mint ERC-20 tokens or buy them with ETH</li>
            <li>Create your own NFTs (ERC-721 or ERC-1155)</li>
            <li>List your NFTs on the marketplace</li>
            <li>Buy NFTs from other users using tokens</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export default Home;
