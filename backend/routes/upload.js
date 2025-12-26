const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { 
  uploadFileToPinata, 
  uploadJSONToPinata, 
  generateNFTMetadata 
} = require('../utils/pinata');

const router = express.Router();

// Configuration Multer pour upload temporaire
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|svg/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

/**
 * POST /api/upload/image
 * Upload une image vers IPFS via Pinata
 */
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const filePath = req.file.path;
    const readableStreamForFile = fs.createReadStream(filePath);
    
    const result = await uploadFileToPinata(readableStreamForFile, req.file.originalname);
    
    // Supprimer le fichier temporaire
    fs.unlinkSync(filePath);
    
    if (result.success) {
      res.json({
        success: true,
        ipfsHash: result.ipfsHash,
        imageUrl: result.pinataUrl,
        message: 'Image uploaded to IPFS successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/upload/metadata
 * Upload les métadonnées NFT vers IPFS
 */
router.post('/metadata', async (req, res) => {
  try {
    const { name, description, imageIpfsHash, attributes } = req.body;
    
    if (!name || !description || !imageIpfsHash) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, description, imageIpfsHash' 
      });
    }
    
    const metadata = generateNFTMetadata(name, description, imageIpfsHash, attributes || []);
    const result = await uploadJSONToPinata(metadata, `${name}-metadata`);
    
    if (result.success) {
      res.json({
        success: true,
        ipfsHash: result.ipfsHash,
        metadataUrl: result.metadataUrl,
        metadata: metadata,
        message: 'Metadata uploaded to IPFS successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    console.error('Error uploading metadata:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * POST /api/upload/complete
 * Upload complet : image + métadonnées
 */
router.post('/complete', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const { name, description, attributes } = req.body;
    
    if (!name || !description) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, description' 
      });
    }

    // Upload de l'image
    const filePath = req.file.path;
    const readableStreamForFile = fs.createReadStream(filePath);
    
    const imageResult = await uploadFileToPinata(readableStreamForFile, req.file.originalname);
    fs.unlinkSync(filePath);
    
    if (!imageResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to upload image: ' + imageResult.error
      });
    }

    // Upload des métadonnées
    const parsedAttributes = attributes ? JSON.parse(attributes) : [];
    const metadata = generateNFTMetadata(name, description, imageResult.ipfsHash, parsedAttributes);
    const metadataResult = await uploadJSONToPinata(metadata, `${name}-metadata`);
    
    if (!metadataResult.success) {
      return res.status(500).json({
        success: false,
        error: 'Failed to upload metadata: ' + metadataResult.error
      });
    }

    res.json({
      success: true,
      image: {
        ipfsHash: imageResult.ipfsHash,
        url: imageResult.pinataUrl
      },
      metadata: {
        ipfsHash: metadataResult.ipfsHash,
        url: metadataResult.metadataUrl,
        data: metadata
      },
      message: 'NFT uploaded to IPFS successfully'
    });
  } catch (error) {
    console.error('Error in complete upload:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
