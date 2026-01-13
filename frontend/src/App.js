import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';

// Pages
import Home from './pages/Home';
import MintERC20 from './pages/MintERC20';
import MintERC721 from './pages/MintERC721';
import MintERC1155 from './pages/MintERC1155';
import Marketplace from './pages/Marketplace';
import MyNFTs from './pages/MyNFTs';
import TransactionHistory from './pages/TransactionHistory';

// Context
import { Web3Provider, useWeb3 } from './context/Web3Context';

function App() {
  return (
    <Web3Provider>
      <Router>
        <div className="App">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/mint-erc20" element={<MintERC20 />} />
            <Route path="/mint-erc721" element={<MintERC721 />} />
            <Route path="/mint-erc1155" element={<MintERC1155 />} />
            <Route path="/marketplace" element={<Marketplace />} />
            <Route path="/my-nfts" element={<MyNFTs />} />
            <Route path="/history" element={<TransactionHistory />} />
          </Routes>
        </div>
      </Router>
    </Web3Provider>
  );
}

function Navbar() {
  const { account, isConnected, connectWallet, disconnectWallet } = useWeb3();

  const handleWalletAction = () => {
    if (isConnected) {
      disconnectWallet();
    } else {
      connectWallet();
    }
  };

  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="navbar-brand">
          🎨 NFT Marketplace
        </Link>
        <div className="navbar-links">
          <Link to="/">Home</Link>
          <Link to="/mint-erc20">Mint Tokens</Link>
          <Link to="/mint-erc721">Mint NFT 721</Link>
          <Link to="/mint-erc1155">Mint NFT 1155</Link>
          <Link to="/marketplace">Marketplace</Link>
          <Link to="/my-nfts">My NFTs</Link>
          <Link to="/history">History</Link>
          <button 
            onClick={handleWalletAction}
            className="wallet-button"
            style={{
              marginLeft: '20px',
              padding: '8px 16px',
              backgroundColor: isConnected ? '#ff4444' : '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: 'bold'
            }}
          >
            {isConnected 
              ? `🔌 ${account.slice(0, 6)}...${account.slice(-4)}` 
              : '🔗 Connect Wallet'}
          </button>
        </div>
      </div>
    </nav>
  );
}

export default App;
