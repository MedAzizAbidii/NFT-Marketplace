const express = require('express');
const router = express.Router();

// Stockage en mémoire des NFTs (dans une vraie app, utiliser une BDD)
let nftDatabase = [];

/**
 * POST /api/nft/register
 * Enregistre un NFT minté dans la base de données
 */
router.post('/register', async (req, res) => {
  try {
    const { 
      tokenId, 
      tokenType, // 'ERC721' ou 'ERC1155'
      contractAddress,
      owner,
      metadataUrl,
      imageUrl,
      name,
      description,
      attributes
    } = req.body;

    if (!tokenId || !tokenType || !contractAddress || !owner) {
      return res.status(400).json({ 
        error: 'Missing required fields' 
      });
    }

    const nft = {
      id: Date.now().toString(),
      tokenId,
      tokenType,
      contractAddress,
      owner,
      metadataUrl,
      imageUrl,
      name,
      description,
      attributes: attributes || [],
      mintedAt: new Date().toISOString(),
      listed: false
    };

    nftDatabase.push(nft);

    res.json({
      success: true,
      nft,
      message: 'NFT registered successfully'
    });
  } catch (error) {
    console.error('Error registering NFT:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/nft/all
 * Récupère tous les NFTs
 */
router.get('/all', (req, res) => {
  res.json({
    success: true,
    nfts: nftDatabase,
    count: nftDatabase.length
  });
});

/**
 * GET /api/nft/:tokenId
 * Récupère un NFT par son tokenId
 */
router.get('/:tokenId', (req, res) => {
  const { tokenId } = req.params;
  const nft = nftDatabase.find(n => n.tokenId === tokenId);

  if (nft) {
    res.json({
      success: true,
      nft
    });
  } else {
    res.status(404).json({
      success: false,
      error: 'NFT not found'
    });
  }
});

/**
 * GET /api/nft/owner/:address
 * Récupère tous les NFTs d'un propriétaire
 */
router.get('/owner/:address', (req, res) => {
  const { address } = req.params;
  const ownerNFTs = nftDatabase.filter(
    n => n.owner.toLowerCase() === address.toLowerCase()
  );

  res.json({
    success: true,
    nfts: ownerNFTs,
    count: ownerNFTs.length
  });
});

/**
 * PUT /api/nft/:tokenId/transfer
 * Met à jour le propriétaire d'un NFT
 */
router.put('/:tokenId/transfer', (req, res) => {
  const { tokenId } = req.params;
  const { newOwner } = req.body;

  const nftIndex = nftDatabase.findIndex(n => n.tokenId === tokenId);

  if (nftIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'NFT not found'
    });
  }

  nftDatabase[nftIndex].owner = newOwner;

  res.json({
    success: true,
    nft: nftDatabase[nftIndex],
    message: 'NFT ownership transferred'
  });
});

module.exports = router;
