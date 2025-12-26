import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';
import { useWeb3 } from '../context/Web3Context';
import NFTMarketplaceABI from '../contracts/NFTMarketplace.json';
import MarketplaceTokenABI from '../contracts/MarketplaceToken.json';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Marketplace() {
  const { account, isConnected, signer, contracts } = useWeb3();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadListings();
  }, []);

  const loadListings = async () => {
    try {
      const response = await axios.get(`${API_URL}/marketplace/listings`);
      if (response.data.success) {
        setListings(response.data.listings);
      }
    } catch (error) {
      console.error('Error loading listings:', error);
    }
  };

  const buyNFT = async (listing) => {
    if (!isConnected) {
      setMessage({ type: 'error', text: 'Please connect your wallet' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      const marketplaceContract = new ethers.Contract(
        contracts.marketplace,
        NFTMarketplaceABI.abi,
        signer
      );

      const tokenContract = new ethers.Contract(
        contracts.token,
        MarketplaceTokenABI.abi,
        signer
      );

      // Approve tokens
      const price = ethers.parseEther(listing.price.toString());
      setMessage({ type: 'info', text: 'Approving tokens...' });
      
      const approveTx = await tokenContract.approve(contracts.marketplace, price);
      await approveTx.wait();

      // Buy NFT
      setMessage({ type: 'info', text: 'Buying NFT...' });
      
      let buyTx;
      if (listing.tokenType === 'ERC721') {
        buyTx = await marketplaceContract.buyNFT721(listing.listingId);
      } else {
        buyTx = await marketplaceContract.buyNFT1155(listing.listingId, listing.amount || 1);
      }

      await buyTx.wait();

      setMessage({ type: 'success', text: 'NFT purchased successfully!' });
      loadListings();

    } catch (error) {
      console.error('Error buying NFT:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to buy NFT' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>🛒 NFT Marketplace</h1>
        <p>Buy and sell NFTs using marketplace tokens</p>
      </div>

      {message.text && (
        <div className={message.type}>
          {message.text}
        </div>
      )}

      {listings.length === 0 ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: '#4a5568' }}>
            No NFTs listed for sale yet
          </p>
        </div>
      ) : (
        <div className="grid">
          {listings.map(listing => (
            <div key={listing.listingId} className="nft-card">
              <div className="nft-card-content">
                <h3>Token #{listing.tokenId}</h3>
                <p><strong>Type:</strong> {listing.tokenType}</p>
                <p><strong>Price:</strong> {listing.price} MTKN</p>
                {listing.tokenType === 'ERC1155' && (
                  <p><strong>Amount:</strong> {listing.amount}</p>
                )}
                <p><strong>Seller:</strong> {listing.seller.substring(0, 6)}...{listing.seller.substring(38)}</p>
                
                {listing.seller.toLowerCase() !== account?.toLowerCase() && (
                  <button
                    className="btn btn-primary"
                    onClick={() => buyNFT(listing)}
                    disabled={loading || !isConnected}
                    style={{ width: '100%', marginTop: '12px' }}
                  >
                    {loading ? 'Processing...' : 'Buy Now'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Marketplace;
