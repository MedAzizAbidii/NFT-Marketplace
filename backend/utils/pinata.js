const pinataSDK = require('@pinata/sdk');
require('dotenv').config();

const pinata = new pinataSDK({
  pinataApiKey: process.env.PINATA_API_KEY,
  pinataSecretApiKey: process.env.PINATA_SECRET_API_KEY
});

// Test la connexion à Pinata
const testPinataConnection = async () => {
  try {
    await pinata.testAuthentication();
    console.log('✅ Pinata authentication successful');
    return true;
  } catch (error) {
    console.error('❌ Pinata authentication failed:', error);
    return false;
  }
};

/**
 * Upload un fichier vers IPFS via Pinata
 */
const uploadFileToPinata = async (fileStream, filename) => {
  try {
    const options = {
      pinataMetadata: {
        name: filename
      }
    };
    
    const result = await pinata.pinFileToIPFS(fileStream, options);
    return {
      success: true,
      ipfsHash: result.IpfsHash,
      pinataUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`
    };
  } catch (error) {
    console.error('Error uploading file to Pinata:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Upload des métadonnées JSON vers IPFS via Pinata
 */
const uploadJSONToPinata = async (jsonData, name) => {
  try {
    const options = {
      pinataMetadata: {
        name: name
      }
    };
    
    const result = await pinata.pinJSONToIPFS(jsonData, options);
    return {
      success: true,
      ipfsHash: result.IpfsHash,
      metadataUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`
    };
  } catch (error) {
    console.error('Error uploading JSON to Pinata:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Génère les métadonnées NFT au format standard
 */
const generateNFTMetadata = (name, description, imageIpfsHash, attributes = []) => {
  return {
    name: name,
    description: description,
    image: `ipfs://${imageIpfsHash}`,
    attributes: attributes,
    external_url: '',
    background_color: ''
  };
};

/**
 * Liste tous les fichiers pinnés sur Pinata
 */
const listPinnedFiles = async () => {
  try {
    const result = await pinata.pinList({ pageLimit: 100 });
    return {
      success: true,
      files: result.rows
    };
  } catch (error) {
    console.error('Error listing pinned files:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  pinata,
  testPinataConnection,
  uploadFileToPinata,
  uploadJSONToPinata,
  generateNFTMetadata,
  listPinnedFiles
};
