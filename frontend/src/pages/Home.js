import React from 'react';
import { useWeb3 } from '../context/Web3Context';
import './Home.css';

function Home() {
  const { account, isConnected, connectWallet, chainId } = useWeb3();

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
