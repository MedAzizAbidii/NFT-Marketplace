import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import MarketplaceTokenABI from '../contracts/MarketplaceToken.json';

function MintERC20() {
  const { account, isConnected, signer, contracts } = useWeb3();
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState('0');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const MINT_PRICE = '0.001'; // 0.001 ETH per token

  const loadBalance = useCallback(async () => {
    try {
      const tokenContract = new ethers.Contract(
        contracts.token,
        MarketplaceTokenABI.abi,
        signer
      );
      const bal = await tokenContract.balanceOf(account);
      setBalance(ethers.formatEther(bal));
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  }, [account, signer, contracts.token]);

  useEffect(() => {
    if (isConnected && contracts.token) {
      loadBalance();
    }
  }, [isConnected, account, contracts.token, loadBalance]);

  const handleMint = async (e) => {
    e.preventDefault();
    
    if (!isConnected) {
      setMessage({ type: 'error', text: 'Please connect your wallet' });
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid amount' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const tokenContract = new ethers.Contract(
        contracts.token,
        MarketplaceTokenABI.abi,
        signer
      );

      const amountInWei = ethers.parseEther(amount);
      const requiredEth = (parseFloat(amount) * parseFloat(MINT_PRICE)).toString();

      const tx = await tokenContract.mintTokens(amountInWei, {
        value: ethers.parseEther(requiredEth)
      });

      setMessage({ type: 'info', text: 'Transaction submitted. Waiting for confirmation...' });
      await tx.wait();

      setMessage({ type: 'success', text: `Successfully minted ${amount} tokens!` });
      setAmount('');
      loadBalance();

    } catch (error) {
      console.error('Error minting tokens:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to mint tokens' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>🪙 Mint ERC-20 Tokens</h1>
        <p>Mint marketplace tokens to buy NFTs</p>
      </div>

      {isConnected && (
        <div className="wallet-info">
          <h3>Your Balance</h3>
          <div className="balance-grid">
            <div className="balance-item">
              <h4>MTKN Balance</h4>
              <p>{parseFloat(balance).toFixed(4)}</p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2>Mint Tokens</h2>
        <p style={{ marginBottom: '20px', color: '#4a5568' }}>
          Price: {MINT_PRICE} ETH per token
        </p>

        {message.text && (
          <div className={message.type}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleMint}>
          <div className="input-group">
            <label>Amount of Tokens</label>
            <input
              type="number"
              step="0.01"
              placeholder="Enter amount (e.g., 100)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
            />
            {amount && (
              <p style={{ marginTop: '8px', color: '#4a5568', fontSize: '14px' }}>
                Total cost: {(parseFloat(amount) * parseFloat(MINT_PRICE)).toFixed(4)} ETH
              </p>
            )}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading || !isConnected}
          >
            {loading ? 'Minting...' : 'Mint Tokens'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default MintERC20;
