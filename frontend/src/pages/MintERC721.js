import React, { useState } from 'react';
import { ethers } from 'ethers';
import axios from 'axios';
import { useWeb3 } from '../context/Web3Context';
import MarketplaceNFT721ABI from '../contracts/MarketplaceNFT721.json';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function MintERC721() {
  const { isConnected, signer, contracts } = useWeb3();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [attributes, setAttributes] = useState([{ trait_type: '', value: '' }]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  const handleAttributeChange = (index, field, value) => {
    const newAttributes = [...attributes];
    newAttributes[index][field] = value;
    setAttributes(newAttributes);
  };

  const addAttribute = () => {
    setAttributes([...attributes, { trait_type: '', value: '' }]);
  };

  const removeAttribute = (index) => {
    const newAttributes = attributes.filter((_, i) => i !== index);
    setAttributes(newAttributes);
  };

  const handleMint = async (e) => {
    e.preventDefault();

    if (!isConnected) {
      setMessage({ type: 'error', text: 'Please connect your wallet' });
      return;
    }

    if (!name || !description || !image) {
      setMessage({ type: 'error', text: 'Please fill all required fields' });
      return;
    }

    try {
      setLoading(true);
      setMessage({ type: '', text: '' });

      // Upload to IPFS via backend
      const formData = new FormData();
      formData.append('image', image);
      formData.append('name', name);
      formData.append('description', description);
      formData.append('attributes', JSON.stringify(attributes.filter(a => a.trait_type)));

      setMessage({ type: 'info', text: 'Uploading to IPFS...' });
      const uploadResponse = await axios.post(`${API_URL}/upload/complete`, formData);

      if (!uploadResponse.data.success) {
        throw new Error('Failed to upload to IPFS');
      }

      const metadataUrl = uploadResponse.data.metadata.url;

      // Mint NFT
      setMessage({ type: 'info', text: 'Minting NFT...' });
      const nftContract = new ethers.Contract(
        contracts.nft721,
        MarketplaceNFT721ABI.abi,
        signer
      );

      const mintPrice = await nftContract.mintPrice();
      const tx = await nftContract.mint(metadataUrl, { value: mintPrice });

      setMessage({ type: 'info', text: 'Waiting for confirmation...' });
      const receipt = await tx.wait();

      // Extract token ID from events
      const event = receipt.logs.find(log => {
        try {
          return nftContract.interface.parseLog(log).name === 'NFTMinted';
        } catch (e) {
          return false;
        }
      });

      let tokenId = 'Unknown';
      if (event) {
        const parsed = nftContract.interface.parseLog(event);
        tokenId = parsed.args.tokenId.toString();
      }

      setMessage({ 
        type: 'success', 
        text: `NFT minted successfully! Token ID: ${tokenId}` 
      });

      // Reset form
      setName('');
      setDescription('');
      setImage(null);
      setAttributes([{ trait_type: '', value: '' }]);
      e.target.reset();

    } catch (error) {
      console.error('Error minting NFT:', error);
      setMessage({ 
        type: 'error', 
        text: error.message || 'Failed to mint NFT' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>🖼️ Mint ERC-721 NFT</h1>
        <p>Create your unique digital collectible</p>
      </div>

      <div className="card">
        <h2>Create NFT</h2>

        {message.text && (
          <div className={message.type}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleMint}>
          <div className="input-group">
            <label>Name *</label>
            <input
              type="text"
              placeholder="Enter NFT name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="input-group">
            <label>Description *</label>
            <textarea
              rows="4"
              placeholder="Enter NFT description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="input-group">
            <label>Image *</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={loading}
              required
            />
          </div>

          <div className="input-group">
            <label>Attributes (Optional)</label>
            {attributes.map((attr, index) => (
              <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                <input
                  type="text"
                  placeholder="Trait type (e.g., Color)"
                  value={attr.trait_type}
                  onChange={(e) => handleAttributeChange(index, 'trait_type', e.target.value)}
                  disabled={loading}
                />
                <input
                  type="text"
                  placeholder="Value (e.g., Blue)"
                  value={attr.value}
                  onChange={(e) => handleAttributeChange(index, 'value', e.target.value)}
                  disabled={loading}
                />
                {attributes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeAttribute(index)}
                    className="btn btn-secondary"
                    disabled={loading}
                    style={{ padding: '8px 16px' }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addAttribute}
              className="btn btn-secondary"
              disabled={loading}
              style={{ marginTop: '10px' }}
            >
              + Add Attribute
            </button>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={loading || !isConnected}
          >
            {loading ? 'Minting...' : 'Mint NFT'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default MintERC721;
