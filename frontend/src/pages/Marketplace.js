import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';
import { useWeb3 } from '../context/Web3Context';
import NFTMarketplaceABI from '../contracts/NFTMarketplace.json';
import MarketplaceTokenABI from '../contracts/MarketplaceToken.json';
import MarketplaceNFT721ABI from '../contracts/MarketplaceNFT721.json';
import MarketplaceNFT1155ABI from '../contracts/MarketplaceNFT1155.json';
import './Marketplace.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function Marketplace() {
  const { account, isConnected, signer, provider, contracts } = useWeb3();
  const [listings, setListings] = useState([]);
  const [filteredListings, setFilteredListings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [selectedNFT, setSelectedNFT] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [imageModal, setImageModal] = useState(null);

  useEffect(() => {
    loadListings();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [listings, searchTerm, filterType, sortBy, priceRange]);

  const applyFiltersAndSort = () => {
    let filtered = [...listings];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(listing => 
        listing.metadata?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        listing.metadata?.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        listing.tokenId.toString().includes(searchTerm)
      );
    }

    // Type filter
    if (filterType !== 'ALL') {
      filtered = filtered.filter(listing => listing.tokenType === filterType);
    }

    // Price range filter
    if (priceRange.min) {
      filtered = filtered.filter(listing => parseFloat(listing.price) >= parseFloat(priceRange.min));
    }
    if (priceRange.max) {
      filtered = filtered.filter(listing => parseFloat(listing.price) <= parseFloat(priceRange.max));
    }

    // Sort
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        break;
      case 'price-high':
        filtered.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
        break;
      case 'oldest':
        filtered.sort((a, b) => a.listingId - b.listingId);
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => b.listingId - a.listingId);
        break;
    }

    setFilteredListings(filtered);
  };

  const loadListings = async () => {
    try {
      const response = await axios.get(`${API_URL}/marketplace/listings`);
      if (response.data.success) {
        // Fetch metadata for each listing
        const listingsWithMetadata = await Promise.all(
          response.data.listings.map(async (listing) => {
            try {
              const metadata = await fetchNFTMetadata(listing);
              return { ...listing, metadata };
            } catch (error) {
              console.error('Error fetching metadata for listing:', listing.listingId, error);
              return listing;
            }
          })
        );
        setListings(listingsWithMetadata);
      }
    } catch (error) {
      console.error('Error loading listings:', error);
    }
  };

  const fetchNFTMetadata = async (listing) => {
    try {
      if (!provider) return null;

      let contract, tokenURI;
      
      if (listing.tokenType === 'ERC721') {
        contract = new ethers.Contract(listing.nftContract, MarketplaceNFT721ABI.abi, provider);
        tokenURI = await contract.tokenURI(listing.tokenId);
      } else {
        contract = new ethers.Contract(listing.nftContract, MarketplaceNFT1155ABI.abi, provider);
        tokenURI = await contract.uri(listing.tokenId);
      }

      // Fetch metadata from URI
      const metadataResponse = await axios.get(tokenURI);
      return metadataResponse.data;
    } catch (error) {
      console.error('Error fetching NFT metadata:', error);
      return null;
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

      {/* Search and Filter Controls */}
      <div className="marketplace-controls">
        <div className="search-bar">
          <input
            type="text"
            placeholder="🔍 Search NFTs by name, description, or token ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls">
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className="filter-select"
          >
            <option value="ALL">All Types</option>
            <option value="ERC721">ERC-721</option>
            <option value="ERC1155">ERC-1155</option>
          </select>

          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
          </select>

          <input
            type="number"
            placeholder="Min Price"
            value={priceRange.min}
            onChange={(e) => setPriceRange({...priceRange, min: e.target.value})}
            className="price-input"
          />

          <input
            type="number"
            placeholder="Max Price"
            value={priceRange.max}
            onChange={(e) => setPriceRange({...priceRange, max: e.target.value})}
            className="price-input"
          />

          {(searchTerm || filterType !== 'ALL' || sortBy !== 'newest' || priceRange.min || priceRange.max) && (
            <button 
              onClick={() => {
                setSearchTerm('');
                setFilterType('ALL');
                setSortBy('newest');
                setPriceRange({ min: '', max: '' });
              }}
              className="clear-filters-btn"
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="results-count">
          {filteredListings.length} NFT{filteredListings.length !== 1 ? 's' : ''} found
        </div>

        <div className="view-toggle">
          <button 
            className={viewMode === 'grid' ? 'active' : ''} 
            onClick={() => setViewMode('grid')}
            title="Grid View"
          >
            ⊞
          </button>
          <button 
            className={viewMode === 'list' ? 'active' : ''} 
            onClick={() => setViewMode('list')}
            title="List View"
          >
            ☰
          </button>
        </div>
      </div>

      {filteredListings.length === 0 && !loading ? (
        <div className="card">
          <p style={{ textAlign: 'center', color: 'rgba(255, 255, 255, 0.7)' }}>
            {listings.length === 0 ? 'No NFTs listed for sale yet' : 'No NFTs match your filters'}
          </p>
        </div>
      ) : loading ? (
        <div className={`marketplace-grid ${viewMode}`}>
          {[...Array(6)].map((_, idx) => (
            <div key={idx} className="marketplace-nft-card skeleton">
              <div className="nft-image-wrapper skeleton-image">
                <div className="skeleton-shimmer"></div>
              </div>
              <div className="nft-details">
                <div className="skeleton-title skeleton-shimmer"></div>
                <div className="skeleton-text skeleton-shimmer"></div>
                <div className="skeleton-text short skeleton-shimmer"></div>
                <div className="skeleton-button skeleton-shimmer"></div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`marketplace-grid ${viewMode}`}>
          {filteredListings.map(listing => (
            <div key={listing.listingId} className="marketplace-nft-card">
              <div className="nft-image-wrapper" onClick={() => setSelectedNFT(listing)}>
                {listing.metadata?.image ? (
                  <img 
                    src={listing.metadata.image} 
                    alt={listing.metadata.name || `Token #${listing.tokenId}`}
                    className="nft-actual-image"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageModal(listing.metadata.image);
                    }}
                  />
                ) : (
                  <div className="nft-image-placeholder">
                    <div className="nft-token-id">#{listing.tokenId}</div>
                  </div>
                )}
                <div className="nft-type-badge">{listing.tokenType}</div>
                <div className="nft-glow-effect"></div>
              </div>
              
              <div className="nft-details">
                <h3 className="nft-title">
                  {listing.metadata?.name || `${listing.tokenType} Token #${listing.tokenId}`}
                </h3>

                {listing.metadata?.description && (
                  <p className="nft-description">{listing.metadata.description}</p>
                )}
                
                <div className="nft-info-grid">
                  <div className="nft-info-item">
                    <span className="info-label">Price</span>
                    <span className="info-value">{listing.price} MTKN</span>
                  </div>
                  
                  {listing.tokenType === 'ERC1155' && (
                    <div className="nft-info-item">
                      <span className="info-label">Amount</span>
                      <span className="info-value">{listing.amount}</span>
                    </div>
                  )}
                </div>

                <div className="nft-seller">
                  <span className="seller-label">Seller</span>
                  <span className="seller-address">
                    {listing.seller.substring(0, 6)}...{listing.seller.substring(38)}
                  </span>
                </div>
                
                {listing.seller.toLowerCase() !== account?.toLowerCase() && (
                  <button
                    className="nft-buy-button"
                    onClick={() => buyNFT(listing)}
                    disabled={loading || !isConnected}
                  >
                    {loading ? '⏳ Processing...' : '🛒 Buy Now'}
                  </button>
                )}

                {listing.seller.toLowerCase() === account?.toLowerCase() && (
                  <div className="owner-badge">
                    ✨ You own this
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NFT Details Modal */}
      {selectedNFT && (
        <div className="modal-overlay" onClick={() => setSelectedNFT(null)}>
          <div className="nft-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedNFT(null)}>×</button>
            
            <div className="modal-content">
              <div className="modal-image-section">
                {selectedNFT.metadata?.image ? (
                  <img 
                    src={selectedNFT.metadata.image} 
                    alt={selectedNFT.metadata?.name || `Token #${selectedNFT.tokenId}`}
                    className="modal-nft-image"
                    onClick={() => setImageModal(selectedNFT.metadata.image)}
                  />
                ) : (
                  <div className="modal-image-placeholder">
                    <div className="modal-token-id">#{selectedNFT.tokenId}</div>
                  </div>
                )}
              </div>

              <div className="modal-details-section">
                <div className="modal-header">
                  <h2>{selectedNFT.metadata?.name || `${selectedNFT.tokenType} Token #${selectedNFT.tokenId}`}</h2>
                  <span className="modal-type-badge">{selectedNFT.tokenType}</span>
                </div>

                {selectedNFT.metadata?.description && (
                  <div className="modal-description">
                    <h3>Description</h3>
                    <p>{selectedNFT.metadata.description}</p>
                  </div>
                )}

                <div className="modal-info">
                  <div className="modal-info-row">
                    <span className="label">Token ID</span>
                    <span className="value">#{selectedNFT.tokenId}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Price</span>
                    <span className="value price">{selectedNFT.price} MTKN</span>
                  </div>
                  {selectedNFT.tokenType === 'ERC1155' && (
                    <div className="modal-info-row">
                      <span className="label">Amount Available</span>
                      <span className="value">{selectedNFT.amount}</span>
                    </div>
                  )}
                  <div className="modal-info-row">
                    <span className="label">Seller</span>
                    <span className="value address">{selectedNFT.seller}</span>
                  </div>
                  <div className="modal-info-row">
                    <span className="label">Contract</span>
                    <span className="value address">{selectedNFT.nftContract}</span>
                  </div>
                </div>

                {selectedNFT.metadata?.attributes && selectedNFT.metadata.attributes.length > 0 && (
                  <div className="modal-attributes">
                    <h3>Attributes</h3>
                    <div className="attributes-grid">
                      {selectedNFT.metadata.attributes.map((attr, idx) => (
                        <div key={idx} className="attribute-card">
                          <div className="attr-type">{attr.trait_type}</div>
                          <div className="attr-value">{attr.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedNFT.seller.toLowerCase() !== account?.toLowerCase() ? (
                  <button
                    className="modal-buy-button"
                    onClick={() => {
                      buyNFT(selectedNFT);
                      setSelectedNFT(null);
                    }}
                    disabled={loading || !isConnected}
                  >
                    {loading ? '⏳ Processing...' : '🛒 Buy Now'}
                  </button>
                ) : (
                  <div className="modal-owner-badge">
                    ✨ You own this NFT
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Zoom Modal */}
      {imageModal && (
        <div className="image-modal-overlay" onClick={() => setImageModal(null)}>
          <button className="image-modal-close" onClick={() => setImageModal(null)}>×</button>
          <img src={imageModal} alt="NFT Full Size" className="image-modal-content" />
        </div>
      )}
    </div>
  );
}

export default Marketplace;
