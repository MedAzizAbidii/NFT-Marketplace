# 🎨 NFT Marketplace DApp

DApp Ethereum complète avec NFT Marketplace, tokens ERC-20, NFT ERC-721, NFT ERC-1155, backend Node.js/Express avec IPFS/Pinata, et frontend React.js avec MetaMask.

## 📋 Fonctionnalités

### Smart Contracts
- ✅ **ERC-20 Token** - Monnaie interne de la marketplace (MTKN)
- ✅ **ERC-721 NFT** - NFTs uniques avec métadonnées IPFS
- ✅ **ERC-1155 NFT** - Tokens semi-fongibles multiples
- ✅ **NFT Marketplace** - Achat/vente de NFTs avec tokens ERC-20
- ✅ **Sécurité** - ReentrancyGuard, Ownable, modifiers

### Backend (Node.js/Express)
- ✅ Upload d'images vers IPFS via Pinata
- ✅ Génération automatique de métadonnées JSON
- ✅ API REST pour gérer les NFTs et le marketplace
- ✅ Support des attributs personnalisés

### Frontend (React.js)
- ✅ Connexion MetaMask
- ✅ Affichage des balances (ETH + ERC-20)
- ✅ Mint de tokens ERC-20
- ✅ Mint de NFTs ERC-721 avec upload d'image
- ✅ Mint de NFTs ERC-1155
- ✅ Marketplace pour acheter/vendre des NFTs
- ✅ Gestion de la collection personnelle

## 🚀 Installation

### Prérequis
- Node.js v16+
- MetaMask installé dans le navigateur
- Compte Pinata (pour IPFS)
- Alchemy ou Infura (pour RPC)

### 1. Cloner et installer les dépendances

```bash
# Installer les dépendances root (Hardhat)
npm install

# Installer les dépendances backend
cd backend
npm install
cd ..

# Installer les dépendances frontend
cd frontend
npm install
cd ..
```

### 2. Configuration

#### Configuration Root (.env)
```bash
cp .env.example .env
```

Remplir les variables dans `.env`:
- `PRIVATE_KEY` - Clé privée de votre wallet (SANS 0x)
- `GOERLI_RPC_URL` ou `SEPOLIA_RPC_URL` - URL RPC Alchemy/Infura
- `ETHERSCAN_API_KEY` - Pour vérifier les contracts
- `PINATA_API_KEY`, `PINATA_SECRET_API_KEY`, `PINATA_JWT` - Credentials Pinata

#### Configuration Backend
```bash
cd backend
cp .env.example .env
```

Remplir avec les mêmes credentials Pinata.

#### Configuration Frontend
```bash
cd frontend
cp .env.example .env
```

Les adresses des contracts seront ajoutées après déploiement.

## 📦 Compilation et Tests

### Compiler les smart contracts
```bash
npm run compile
```

### Lancer les tests
```bash
npm test
```

### Rapport de gas
```bash
REPORT_GAS=true npm test
```

## 🌐 Déploiement

### 1. Déploiement Local (Hardhat Network)

Terminal 1 - Lancer le node local:
```bash
npm run node
```

Terminal 2 - Déployer les contracts:
```bash
npm run deploy:local
```

### 2. Déploiement Testnet (Goerli/Sepolia)

```bash
npm run deploy:goerli
# ou
npm run deploy:sepolia
```

### 3. Après le déploiement

Les adresses des contracts seront affichées et sauvegardées dans `deployments/[network].json`.

**Mettre à jour les fichiers .env:**

1. Root `.env`:
```
MARKETPLACE_TOKEN_ADDRESS=0x...
NFT_721_ADDRESS=0x...
NFT_1155_ADDRESS=0x...
MARKETPLACE_ADDRESS=0x...
```

2. Frontend `.env`:
```
REACT_APP_TOKEN_ADDRESS=0x...
REACT_APP_NFT721_ADDRESS=0x...
REACT_APP_NFT1155_ADDRESS=0x...
REACT_APP_MARKETPLACE_ADDRESS=0x...
```

## 🖥️ Lancer l'Application

### 1. Backend
```bash
cd backend
npm start
# ou en mode dev
npm run dev
```

Le backend sera disponible sur `http://localhost:5000`

### 2. Frontend
```bash
cd frontend
npm start
```

Le frontend sera disponible sur `http://localhost:3000`

## 📚 Structure du Projet

```
Marketplace NFT/
├── contracts/              # Smart contracts Solidity
│   ├── MarketplaceToken.sol       # ERC-20
│   ├── MarketplaceNFT721.sol      # ERC-721
│   ├── MarketplaceNFT1155.sol     # ERC-1155
│   └── NFTMarketplace.sol         # Marketplace
├── scripts/
│   └── deploy.js          # Script de déploiement
├── test/                  # Tests Hardhat
│   ├── MarketplaceToken.test.js
│   └── NFTMarketplace.test.js
├── backend/               # API Node.js/Express
│   ├── server.js
│   ├── routes/
│   │   ├── upload.js      # Upload IPFS
│   │   ├── nft.js         # Gestion NFTs
│   │   └── marketplace.js # Gestion marketplace
│   └── utils/
│       └── pinata.js      # Helpers Pinata
├── frontend/              # Interface React.js
│   ├── public/
│   └── src/
│       ├── context/
│       │   └── Web3Context.js    # Contexte Web3/MetaMask
│       ├── pages/
│       │   ├── Home.js
│       │   ├── MintERC20.js
│       │   ├── MintERC721.js
│       │   ├── MintERC1155.js
│       │   ├── Marketplace.js
│       │   └── MyNFTs.js
│       └── contracts/     # ABIs des contracts
├── hardhat.config.js
└── package.json
```

## 🎯 Utilisation

### 1. Connexion MetaMask
- Cliquer sur "Connect MetaMask"
- Approuver la connexion dans MetaMask
- Vérifier que vous êtes sur le bon réseau

### 2. Mint des Tokens ERC-20
- Aller sur "Mint Tokens"
- Entrer le montant désiré
- Payer en ETH (0.001 ETH par token)

### 3. Mint un NFT ERC-721
- Aller sur "Mint NFT 721"
- Remplir le nom et la description
- Uploader une image
- Ajouter des attributs (optionnel)
- Payer les frais de mint (0.01 ETH)

### 4. Mint des NFTs ERC-1155
- Le propriétaire doit d'abord créer des token types
- Sélectionner un token type existant
- Entrer le montant à mint
- Payer les frais (0.005 ETH par token)

### 5. Vendre un NFT
- Aller sur "My NFTs"
- Cliquer sur "List for Sale" sur un NFT
- Entrer le prix en MTKN
- Approuver le contract marketplace

### 6. Acheter un NFT
- Aller sur "Marketplace"
- Parcourir les NFTs disponibles
- Cliquer sur "Buy Now"
- Approuver les tokens et confirmer l'achat

## 🔐 Sécurité

Les smart contracts incluent:
- **ReentrancyGuard** - Protection contre les attaques de reentrancy
- **Ownable** - Contrôle d'accès pour fonctions admin
- **SafeMath** - Protection contre overflow (intégré dans Solidity 0.8+)
- **Modifiers** - Validation des entrées
- **Events** - Traçabilité de toutes les actions

## 📝 Contracts

### MarketplaceToken (ERC-20)
- `mintTokens(amount)` - Mint des tokens en payant ETH
- `burn(amount)` - Brûler des tokens
- `withdraw()` - Retirer ETH (owner)

### MarketplaceNFT721 (ERC-721)
- `mint(tokenURI)` - Mint un NFT unique
- `ownerMint(to, tokenURI)` - Mint gratuit (owner)
- `setMintPrice(newPrice)` - Changer le prix de mint

### MarketplaceNFT1155 (ERC-1155)
- `createToken(tokenURI, maxSupply)` - Créer un type de token (owner)
- `mint(tokenId, amount)` - Mint des tokens
- `mintBatch(tokenIds[], amounts[])` - Mint batch

### NFTMarketplace
- `listNFT721(contract, tokenId, price)` - Lister un NFT 721
- `listNFT1155(contract, tokenId, amount, pricePerUnit)` - Lister un NFT 1155
- `buyNFT721(listingId)` - Acheter un NFT 721
- `buyNFT1155(listingId, amount)` - Acheter un NFT 1155
- `cancelListing721/1155(listingId)` - Annuler un listing
- `setPlatformFee(newFee)` - Modifier les frais (owner)

## 🛠️ Technologies

- **Blockchain**: Ethereum, Solidity 0.8.20
- **Framework**: Hardhat
- **Libraries**: OpenZeppelin Contracts
- **Frontend**: React.js, Ethers.js
- **Backend**: Node.js, Express
- **Storage**: IPFS via Pinata
- **Wallet**: MetaMask

## 🔗 Liens Utiles

- [OpenZeppelin](https://www.openzeppelin.com/)
- [Hardhat](https://hardhat.org/)
- [Ethers.js](https://docs.ethers.org/)
- [Pinata](https://www.pinata.cloud/)
- [Alchemy](https://www.alchemy.com/)
- [MetaMask](https://metamask.io/)

## 📄 License

MIT License

## 🤝 Contribution

Les contributions sont les bienvenues! N'hésitez pas à ouvrir une issue ou une pull request.

## ⚠️ Avertissement

Ce projet est fourni à des fins éducatives. Avant de déployer en production sur mainnet, assurez-vous de:
- Faire un audit de sécurité complet des smart contracts
- Tester exhaustivement sur testnet
- Vérifier tous les paramètres de configuration
- Comprendre les risques associés aux smart contracts

## 📞 Support

Pour toute question ou problème, ouvrez une issue sur le repository.

---

Fait avec ❤️ pour la communauté Ethereum
