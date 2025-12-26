const express = require('express');
const router = express.Router();

// Stockage en mémoire des listings (dans une vraie app, utiliser une BDD)
let listingsDatabase = [];
let salesHistory = [];

/**
 * POST /api/marketplace/list
 * Crée un nouveau listing pour vendre un NFT
 */
router.post('/list', (req, res) => {
  try {
    const {
      listingId,
      seller,
      nftContract,
      tokenId,
      tokenType, // 'ERC721' ou 'ERC1155'
      amount, // Pour ERC1155
      price,
      pricePerUnit // Pour ERC1155
    } = req.body;

    if (!listingId || !seller || !nftContract || !tokenId || !tokenType) {
      return res.status(400).json({ 
        error: 'Missing required fields' 
      });
    }

    const listing = {
      listingId,
      seller,
      nftContract,
      tokenId,
      tokenType,
      amount: amount || 1,
      price: price || pricePerUnit,
      pricePerUnit,
      active: true,
      listedAt: new Date().toISOString()
    };

    listingsDatabase.push(listing);

    res.json({
      success: true,
      listing,
      message: 'NFT listed successfully'
    });
  } catch (error) {
    console.error('Error creating listing:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/marketplace/listings
 * Récupère tous les listings actifs
 */
router.get('/listings', (req, res) => {
  const activeListings = listingsDatabase.filter(l => l.active);
  
  res.json({
    success: true,
    listings: activeListings,
    count: activeListings.length
  });
});

/**
 * GET /api/marketplace/listing/:listingId
 * Récupère un listing spécifique
 */
router.get('/listing/:listingId', (req, res) => {
  const { listingId } = req.params;
  const listing = listingsDatabase.find(l => l.listingId === listingId);

  if (listing) {
    res.json({
      success: true,
      listing
    });
  } else {
    res.status(404).json({
      success: false,
      error: 'Listing not found'
    });
  }
});

/**
 * POST /api/marketplace/sale
 * Enregistre une vente
 */
router.post('/sale', (req, res) => {
  try {
    const {
      listingId,
      buyer,
      seller,
      tokenId,
      amount,
      price,
      txHash
    } = req.body;

    const sale = {
      saleId: Date.now().toString(),
      listingId,
      buyer,
      seller,
      tokenId,
      amount: amount || 1,
      price,
      txHash,
      soldAt: new Date().toISOString()
    };

    salesHistory.push(sale);

    // Mettre à jour le listing
    const listingIndex = listingsDatabase.findIndex(l => l.listingId === listingId);
    if (listingIndex !== -1) {
      if (listingsDatabase[listingIndex].tokenType === 'ERC1155') {
        listingsDatabase[listingIndex].amount -= amount;
        if (listingsDatabase[listingIndex].amount <= 0) {
          listingsDatabase[listingIndex].active = false;
        }
      } else {
        listingsDatabase[listingIndex].active = false;
      }
    }

    res.json({
      success: true,
      sale,
      message: 'Sale recorded successfully'
    });
  } catch (error) {
    console.error('Error recording sale:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * PUT /api/marketplace/listing/:listingId/cancel
 * Annule un listing
 */
router.put('/listing/:listingId/cancel', (req, res) => {
  const { listingId } = req.params;
  const listingIndex = listingsDatabase.findIndex(l => l.listingId === listingId);

  if (listingIndex === -1) {
    return res.status(404).json({
      success: false,
      error: 'Listing not found'
    });
  }

  listingsDatabase[listingIndex].active = false;

  res.json({
    success: true,
    listing: listingsDatabase[listingIndex],
    message: 'Listing cancelled'
  });
});

/**
 * GET /api/marketplace/sales
 * Récupère l'historique des ventes
 */
router.get('/sales', (req, res) => {
  res.json({
    success: true,
    sales: salesHistory,
    count: salesHistory.length
  });
});

/**
 * GET /api/marketplace/seller/:address
 * Récupère les listings d'un vendeur
 */
router.get('/seller/:address', (req, res) => {
  const { address } = req.params;
  const sellerListings = listingsDatabase.filter(
    l => l.seller.toLowerCase() === address.toLowerCase()
  );

  res.json({
    success: true,
    listings: sellerListings,
    count: sellerListings.length
  });
});

module.exports = router;
