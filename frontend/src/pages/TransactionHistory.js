import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import NFTMarketplaceABI from '../contracts/NFTMarketplace.json';
import MarketplaceTokenABI from '../contracts/MarketplaceToken.json';
import './TransactionHistory.css';

function TransactionHistory() {
  const { account, isConnected, provider, contracts } = useWeb3();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL'); // 'ALL', 'BOUGHT', 'SOLD', 'MINTED', 'LISTED'

  useEffect(() => {
    if (isConnected && account) {
      loadTransactions();
    }
  }, [account, isConnected]);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const txHistory = [];

      const marketplaceContract = new ethers.Contract(
        contracts.marketplace,
        NFTMarketplaceABI.abi,
        provider
      );

      const tokenContract = new ethers.Contract(
        contracts.token,
        MarketplaceTokenABI.abi,
        provider
      );

      // Get NFT721Listed events
      const listed721Filter = marketplaceContract.filters.NFT721Listed(null, account);
      const listed721Events = await marketplaceContract.queryFilter(listed721Filter);
      
      for (const event of listed721Events) {
        const block = await event.getBlock();
        txHistory.push({
          type: 'LISTED',
          tokenType: 'ERC721',
          tokenId: event.args.tokenId.toString(),
          price: ethers.formatEther(event.args.price),
          timestamp: block.timestamp,
          txHash: event.transactionHash,
          action: 'Listed NFT'
        });
      }

      // Get NFT721Sold events (as buyer)
      const sold721BuyerFilter = marketplaceContract.filters.NFT721Sold(null, null, account);
      const sold721BuyerEvents = await marketplaceContract.queryFilter(sold721BuyerFilter);
      
      for (const event of sold721BuyerEvents) {
        const block = await event.getBlock();
        txHistory.push({
          type: 'BOUGHT',
          tokenType: 'ERC721',
          tokenId: event.args.tokenId.toString(),
          price: ethers.formatEther(event.args.price),
          from: event.args.seller,
          timestamp: block.timestamp,
          txHash: event.transactionHash,
          action: 'Purchased NFT'
        });
      }

      // Get NFT721Sold events (as seller)
      const sold721SellerFilter = marketplaceContract.filters.NFT721Sold(null, account);
      const sold721SellerEvents = await marketplaceContract.queryFilter(sold721SellerFilter);
      
      for (const event of sold721SellerEvents) {
        const block = await event.getBlock();
        txHistory.push({
          type: 'SOLD',
          tokenType: 'ERC721',
          tokenId: event.args.tokenId.toString(),
          price: ethers.formatEther(event.args.price),
          to: event.args.buyer,
          timestamp: block.timestamp,
          txHash: event.transactionHash,
          action: 'Sold NFT'
        });
      }

      // Get Token Mints
      const mintFilter = tokenContract.filters.Transfer(ethers.ZeroAddress, account);
      const mintEvents = await tokenContract.queryFilter(mintFilter);
      
      for (const event of mintEvents) {
        const block = await event.getBlock();
        txHistory.push({
          type: 'MINTED',
          tokenType: 'MTKN',
          amount: ethers.formatEther(event.args.value),
          timestamp: block.timestamp,
          txHash: event.transactionHash,
          action: 'Minted Tokens'
        });
      }

      // Sort by timestamp (newest first)
      txHistory.sort((a, b) => b.timestamp - a.timestamp);

      setTransactions(txHistory);
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleString();
  };

  const formatAddress = (address) => {
    return `${address.substring(0, 6)}...${address.substring(38)}`;
  };

  const filteredTransactions = transactions.filter(tx => 
    filter === 'ALL' || tx.type === filter
  );

  return (
    <div className="container">
      <div className="page-header">
        <h1>📜 Transaction History</h1>
        <p>View all your marketplace activity</p>
      </div>

      {!isConnected ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
            Please connect your wallet to view transaction history
          </p>
        </div>
      ) : (
        <>
          <div className="history-filters">
            <button 
              className={filter === 'ALL' ? 'active' : ''} 
              onClick={() => setFilter('ALL')}
            >
              All ({transactions.length})
            </button>
            <button 
              className={filter === 'BOUGHT' ? 'active' : ''} 
              onClick={() => setFilter('BOUGHT')}
            >
              Bought ({transactions.filter(t => t.type === 'BOUGHT').length})
            </button>
            <button 
              className={filter === 'SOLD' ? 'active' : ''} 
              onClick={() => setFilter('SOLD')}
            >
              Sold ({transactions.filter(t => t.type === 'SOLD').length})
            </button>
            <button 
              className={filter === 'LISTED' ? 'active' : ''} 
              onClick={() => setFilter('LISTED')}
            >
              Listed ({transactions.filter(t => t.type === 'LISTED').length})
            </button>
            <button 
              className={filter === 'MINTED' ? 'active' : ''} 
              onClick={() => setFilter('MINTED')}
            >
              Minted ({transactions.filter(t => t.type === 'MINTED').length})
            </button>
          </div>

          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner"></div>
              <p>Loading transaction history...</p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="card">
              <p style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
                No transactions found
              </p>
            </div>
          ) : (
            <div className="transactions-list">
              {filteredTransactions.map((tx, idx) => (
                <div key={idx} className={`transaction-card ${tx.type.toLowerCase()}`}>
                  <div className="tx-icon">
                    {tx.type === 'BOUGHT' && '🛒'}
                    {tx.type === 'SOLD' && '💰'}
                    {tx.type === 'LISTED' && '🏷️'}
                    {tx.type === 'MINTED' && '✨'}
                  </div>

                  <div className="tx-details">
                    <div className="tx-header">
                      <span className="tx-action">{tx.action}</span>
                      <span className={`tx-type-badge ${tx.type.toLowerCase()}`}>
                        {tx.type}
                      </span>
                    </div>

                    <div className="tx-info">
                      {tx.tokenType !== 'MTKN' && (
                        <div className="tx-info-row">
                          <span className="label">Token</span>
                          <span className="value">{tx.tokenType} #{tx.tokenId}</span>
                        </div>
                      )}
                      
                      {tx.price && (
                        <div className="tx-info-row">
                          <span className="label">Price</span>
                          <span className="value price">{tx.price} MTKN</span>
                        </div>
                      )}

                      {tx.amount && (
                        <div className="tx-info-row">
                          <span className="label">Amount</span>
                          <span className="value">{tx.amount} MTKN</span>
                        </div>
                      )}

                      {tx.from && (
                        <div className="tx-info-row">
                          <span className="label">From</span>
                          <span className="value address">{formatAddress(tx.from)}</span>
                        </div>
                      )}

                      {tx.to && (
                        <div className="tx-info-row">
                          <span className="label">To</span>
                          <span className="value address">{formatAddress(tx.to)}</span>
                        </div>
                      )}

                      <div className="tx-info-row">
                        <span className="label">Date</span>
                        <span className="value">{formatDate(tx.timestamp)}</span>
                      </div>

                      <div className="tx-info-row">
                        <span className="label">Tx Hash</span>
                        <a 
                          href={`https://etherscan.io/tx/${tx.txHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="value tx-link"
                        >
                          {formatAddress(tx.txHash)} ↗
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default TransactionHistory;
