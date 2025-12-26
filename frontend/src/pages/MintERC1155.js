import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import MarketplaceNFT1155ABI from '../contracts/MarketplaceNFT1155.json';

function MintERC1155() {
  const { isConnected, signer, contracts } = useWeb3();
  const [existingTokens, setExistingTokens] = useState([]);
  const [selectedTokenId, setSelectedTokenId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadExistingTokens = useCallback(async () => {
    try {
      const contract = new ethers.Contract(
        contracts.nft1155,
        MarketplaceNFT1155ABI.abi,
        signer
      );
      
      const totalTypes = await contract.totalTokenTypes();
      const tokens = [];
      
      for (let i = 1; i <= Number(totalTypes); i++) {
        const uri = await contract.uri(i);
        const maxSupply = await contract.maxSupply(i);
        const currentSupply = await contract.currentSupply(i);
        
        tokens.push({
          id: i,
          uri,
          maxSupply: Number(maxSupply),
          currentSupply: Number(currentSupply),
          available: Number(maxSupply) - Number(currentSupply)
        });
      }
      
      setExistingTokens(tokens);
    } catch (error) {
      console.error('Error loading tokens:', error);
    }
  }, [signer, contracts.nft1155]);

  useEffect(() => {
    if (isConnected && contracts.nft1155) {
      loadExistingTokens();
    }
  }, [isConnected, contracts.nft1155, loadExistingTokens]);

  const handleMint = async (e) => {
    e.preventDefault();

    if (!isConnected) {
      setMessage({ type: 'error', text: 'Please connect your wallet' });
      return;
    }

    if (!selectedTokenId || !amount || parseInt(amount) <= 0) {
      setMessage({ type: 'error', text: 'Please select a token and enter valid amount' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const contract = new ethers.Contract(
        contracts.nft1155,
        MarketplaceNFT1155ABI.abi,
        signer
      );

      const mintPrice = await contract.mintPrice();
      const amountBigInt = ethers.getBigInt(amount);
      const totalCost = mintPrice * amountBigInt;

      const tx = await contract.mint(selectedTokenId, amount, { value: totalCost });

      setMessage({ type: 'info', text: 'Waiting for confirmation...' });
      await tx.wait();

      setMessage({ 
        type: 'success', 
        text: `Successfully minted ${amount} tokens!` 
      });

      setSelectedTokenId('');
      setAmount('');
      loadExistingTokens();

    } catch (error) {
      console.error('Error minting:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to mint tokens' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>🎮 Mint ERC-1155 NFT</h1>
        <p>Mint multiple editions of semi-fungible tokens</p>
      </div>

      <div className="card">
        <h2>Mint Tokens</h2>
        <p style={{ marginBottom: '20px', color: '#4a5568' }}>
          Note: Token types must be created by contract owner first
        </p>

        {message.text && (
          <div className={message.type}>
            {message.text}
          </div>
        )}

        {existingTokens.length === 0 ? (
          <p style={{ color: '#4a5568' }}>No token types available yet. Owner must create them first.</p>
        ) : (
          <form onSubmit={handleMint}>
            <div className="input-group">
              <label>Select Token Type</label>
              <select
                value={selectedTokenId}
                onChange={(e) => setSelectedTokenId(e.target.value)}
                disabled={loading}
                required
              >
                <option value="">Choose a token type...</option>
                {existingTokens.map(token => (
                  <option key={token.id} value={token.id}>
                    Token #{token.id} - Available: {token.available}/{token.maxSupply}
                  </option>
                ))}
              </select>
            </div>

            {selectedTokenId && (
              <div style={{ 
                background: '#f7fafc', 
                padding: '16px', 
                borderRadius: '8px', 
                marginBottom: '16px' 
              }}>
                <p><strong>Token ID:</strong> {selectedTokenId}</p>
                <p><strong>Available:</strong> {existingTokens.find(t => t.id === parseInt(selectedTokenId))?.available}</p>
              </div>
            )}

            <div className="input-group">
              <label>Amount to Mint</label>
              <input
                type="number"
                min="1"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              disabled={loading || !isConnected}
            >
              {loading ? 'Minting...' : 'Mint Tokens'}
            </button>
          </form>
        )}
      </div>

      {existingTokens.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h2>Available Token Types</h2>
          <div className="grid">
            {existingTokens.map(token => (
              <div key={token.id} className="nft-card">
                <div className="nft-card-content">
                  <h3>Token #{token.id}</h3>
                  <p><strong>Max Supply:</strong> {token.maxSupply}</p>
                  <p><strong>Minted:</strong> {token.currentSupply}</p>
                  <p><strong>Available:</strong> {token.available}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default MintERC1155;
