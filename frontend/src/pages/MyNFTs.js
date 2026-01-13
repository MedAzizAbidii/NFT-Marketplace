import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';
import { useWeb3 } from '../context/Web3Context';
import MarketplaceNFT721ABI from '../contracts/MarketplaceNFT721.json';
import MarketplaceNFT1155ABI from '../contracts/MarketplaceNFT1155.json';
import NFTMarketplaceABI from '../contracts/NFTMarketplace.json';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function MyNFTs() {
  const { account, isConnected, signer, contracts } = useWeb3();
  const [nfts721, setNfts721] = useState([]);
  const [nfts1155, setNfts1155] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [listPrice, setListPrice] = useState('');
  const [selectedNFT, setSelectedNFT] = useState(null);

  const loadMyNFTs = useCallback(async () => {
    try {
      setLoading(true);

      // Load ERC-721 NFTs
      if (contracts.nft721) {
        const nft721Contract = new ethers.Contract(
          contracts.nft721,
          MarketplaceNFT721ABI.abi,
          signer
        );

        const totalSupply = await nft721Contract.totalSupply();
        const owned721 = [];

        for (let i = 1; i <= Number(totalSupply); i++) {
          try {
            const owner = await nft721Contract.ownerOf(i);
            if (owner.toLowerCase() === account.toLowerCase()) {
              const tokenURI = await nft721Contract.tokenURI(i);
              owned721.push({ tokenId: i, tokenURI, type: 'ERC721' });
            }
          } catch (e) {
            // Token might not exist or be burned
          }
        }

        setNfts721(owned721);
      }

      // Load ERC-1155 NFTs
      if (contracts.nft1155) {
        const nft1155Contract = new ethers.Contract(
          contracts.nft1155,
          MarketplaceNFT1155ABI.abi,
          signer
        );

        const totalTypes = await nft1155Contract.totalTokenTypes();
        const owned1155 = [];

        for (let i = 1; i <= Number(totalTypes); i++) {
          const balance = await nft1155Contract.balanceOf(account, i);
          if (balance > 0) {
            const uri = await nft1155Contract.uri(i);
            owned1155.push({ 
              tokenId: i, 
              balance: Number(balance), 
              uri, 
              type: 'ERC1155' 
            });
          }
        }

        setNfts1155(owned1155);
      }

    } catch (error) {
      console.error('Error loading NFTs:', error);
    } finally {
      setLoading(false);
    }
  }, [account, signer, contracts]);

  useEffect(() => {
    if (isConnected && account) {
      loadMyNFTs();
    }
  }, [isConnected, account, loadMyNFTs]);

  const listNFTForSale = async (nft) => {
    if (!listPrice || parseFloat(listPrice) <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid price' });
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

      const price = ethers.parseEther(listPrice);

      if (nft.type === 'ERC721') {
        // Approve marketplace
        const nft721Contract = new ethers.Contract(
          contracts.nft721,
          MarketplaceNFT721ABI.abi,
          signer
        );

        setMessage({ type: 'info', text: 'Approving NFT...' });
        const approveTx = await nft721Contract.approve(contracts.marketplace, nft.tokenId);
        await approveTx.wait();

        // List NFT
        setMessage({ type: 'info', text: 'Listing NFT...' });
        const listTx = await marketplaceContract.listNFT721(
          contracts.nft721,
          nft.tokenId,
          price
        );
        const receipt = await listTx.wait();

        // Get listing ID from event
        const event = receipt.logs.find(log => {
          try {
            const parsed = marketplaceContract.interface.parseLog(log);
            return parsed.name === 'NFT721Listed';
          } catch (e) {
            return false;
          }
        });

        if (event) {
          const parsed = marketplaceContract.interface.parseLog(event);
          const listingId = parsed.args.listingId.toString();

          // Notify backend
          await axios.post(`${API_URL}/marketplace/list`, {
            listingId,
            seller: account,
            nftContract: contracts.nft721,
            tokenId: nft.tokenId.toString(),
            tokenType: 'ERC721',
            price: listPrice
          });
        }

      } else {
        // ERC1155
        const nft1155Contract = new ethers.Contract(
          contracts.nft1155,
          MarketplaceNFT1155ABI.abi,
          signer
        );

        setMessage({ type: 'info', text: 'Approving NFTs...' });
        const isApproved = await nft1155Contract.isApprovedForAll(account, contracts.marketplace);
        
        if (!isApproved) {
          const approveTx = await nft1155Contract.setApprovalForAll(contracts.marketplace, true);
          await approveTx.wait();
        }

        // List NFT
        setMessage({ type: 'info', text: 'Listing NFT...' });
        const listTx = await marketplaceContract.listNFT1155(
          contracts.nft1155,
          nft.tokenId,
          1, // amount
          price
        );
        const receipt = await listTx.wait();

        // Get listing ID from event
        const event = receipt.logs.find(log => {
          try {
            const parsed = marketplaceContract.interface.parseLog(log);
            return parsed.name === 'NFT1155Listed';
          } catch (e) {
            return false;
          }
        });

        if (event) {
          const parsed = marketplaceContract.interface.parseLog(event);
          const listingId = parsed.args.listingId.toString();

          // Notify backend
          await axios.post(`${API_URL}/marketplace/list`, {
            listingId,
            seller: account,
            nftContract: contracts.nft1155,
            tokenId: nft.tokenId.toString(),
            tokenType: 'ERC1155',
            amount: 1,
            pricePerUnit: listPrice,
            price: listPrice
          });
        }
      }

      setMessage({ type: 'success', text: 'NFT listed successfully!' });
      setListPrice('');
      setSelectedNFT(null);

    } catch (error) {
      console.error('Error listing NFT:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to list NFT' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>🎨 My NFTs</h1>
        <p>View and manage your NFT collection</p>
      </div>

      {message.text && (
        <div className={message.type}>
          {message.text}
        </div>
      )}

      {loading && <div className="loading">Loading your NFTs...</div>}

      {!loading && nfts721.length === 0 && nfts1155.length === 0 && (
        <div className="card">
          <p style={{ textAlign: 'center', color: '#4a5568' }}>
            You don't own any NFTs yet. Mint some to get started!
          </p>
        </div>
      )}

      {nfts721.length > 0 && (
        <div className="card">
          <h2>ERC-721 NFTs ({nfts721.length})</h2>
          <div className="grid">
            {nfts721.map(nft => (
              <div key={nft.tokenId} className="nft-card">
                <div className="nft-card-content">
                  <h3>NFT #{nft.tokenId}</h3>
                  <p><strong>Type:</strong> ERC-721</p>
                  <p style={{ fontSize: '12px', wordBreak: 'break-all' }}>
                    <strong>URI:</strong> {nft.tokenURI.substring(0, 40)}...
                  </p>
                  
                  {selectedNFT?.tokenId === nft.tokenId && selectedNFT?.type === 'ERC721' ? (
                    <div style={{ marginTop: '12px' }}>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Price in MTKN"
                        value={listPrice}
                        onChange={(e) => setListPrice(e.target.value)}
                        style={{ width: '100%', marginBottom: '8px' }}
                      />
                      <button
                        className="btn btn-primary"
                        onClick={() => listNFTForSale(nft)}
                        disabled={loading}
                        style={{ width: '100%', marginBottom: '4px' }}
                      >
                        Confirm Listing
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setSelectedNFT(null)}
                        style={{ width: '100%' }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-primary"
                      onClick={() => setSelectedNFT(nft)}
                      disabled={loading}
                      style={{ width: '100%', marginTop: '12px' }}
                    >
                      List for Sale
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {nfts1155.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h2>ERC-1155 NFTs ({nfts1155.length})</h2>
          <div className="grid">
            {nfts1155.map(nft => (
              <div key={nft.tokenId} className="nft-card">
                <div className="nft-card-content">
                  <h3>Token #{nft.tokenId}</h3>
                  <p><strong>Type:</strong> ERC-1155</p>
                  <p><strong>Balance:</strong> {nft.balance}</p>
                  
                  {selectedNFT?.tokenId === nft.tokenId && selectedNFT?.type === 'ERC1155' ? (
                    <div style={{ marginTop: '12px' }}>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Price per unit in MTKN"
                        value={listPrice}
                        onChange={(e) => setListPrice(e.target.value)}
                        style={{ width: '100%', marginBottom: '8px' }}
                      />
                      <button
                        className="btn btn-primary"
                        onClick={() => listNFTForSale(nft)}
                        disabled={loading}
                        style={{ width: '100%', marginBottom: '4px' }}
                      >
                        Confirm Listing
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => setSelectedNFT(null)}
                        style={{ width: '100%' }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn btn-primary"
                      onClick={() => setSelectedNFT(nft)}
                      disabled={loading}
                      style={{ width: '100%', marginTop: '12px' }}
                    >
                      List for Sale
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default MyNFTs;
