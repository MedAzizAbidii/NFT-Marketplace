# Guide de Déploiement Rapide

## 🚀 Démarrage Rapide

### 1. Installation
```bash
npm install
cd backend && npm install && cd ..
cd frontend && npm install && cd ..
```

### 2. Configuration
```bash
# Copier les fichiers .env
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Configuration Pinata
1. Créer un compte sur [Pinata](https://www.pinata.cloud/)
2. Générer une API Key
3. Ajouter les credentials dans `.env` et `backend/.env`

### 4. Déploiement Local

**Terminal 1** - Node Hardhat:
```bash
npm run node
```

**Terminal 2** - Déploiement:
```bash
npm run deploy:local
```

Copier les adresses affichées dans `frontend/.env`:
```
REACT_APP_TOKEN_ADDRESS=0x...
REACT_APP_NFT721_ADDRESS=0x...
REACT_APP_NFT1155_ADDRESS=0x...
REACT_APP_MARKETPLACE_ADDRESS=0x...
```

**Terminal 3** - Backend:
```bash
cd backend
npm start
```

**Terminal 4** - Frontend:
```bash
cd frontend
npm start
```

### 5. Configuration MetaMask

1. Ajouter le réseau Hardhat Local:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 1337
   - Currency Symbol: ETH

2. Importer un compte de test Hardhat (prendre une clé privée affichée dans Terminal 1)

### 6. Tester l'Application

1. Ouvrir http://localhost:3000
2. Connecter MetaMask
3. Mint des tokens ERC-20
4. Mint un NFT
5. Lister le NFT sur le marketplace
6. Acheter avec un autre compte

## 🌐 Déploiement Testnet (Sepolia)

### 1. Configuration
```bash
# Dans .env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR_API_KEY
PRIVATE_KEY=your_private_key_without_0x
```

### 2. Obtenir des ETH de test
- [Sepolia Faucet](https://sepoliafaucet.com/)
- [Alchemy Sepolia Faucet](https://sepoliafaucet.com/)

### 3. Déployer
```bash
npm run deploy:sepolia
```

### 4. Mettre à jour frontend/.env avec les nouvelles adresses

### 5. Build et déployer le frontend
```bash
cd frontend
npm run build
# Déployer le dossier build/ sur Vercel, Netlify, etc.
```

## ⚡ Commandes Utiles

```bash
# Compiler les contracts
npm run compile

# Lancer les tests
npm test

# Rapport de gas
REPORT_GAS=true npm test

# Nettoyer les artifacts
npx hardhat clean
```

## 🔍 Vérifier les Contracts sur Etherscan

```bash
# Après déploiement sur testnet
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS "CONSTRUCTOR_ARGS"
```

## 📊 Tableau de Bord de Développement

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api
- Hardhat Network: http://127.0.0.1:8545

## ❓ Résolution de Problèmes

### MetaMask ne se connecte pas
- Vérifier que vous êtes sur le bon réseau
- Réinitialiser le compte dans MetaMask (Paramètres > Avancé > Réinitialiser le compte)

### Transaction échoue
- Vérifier que vous avez assez d'ETH pour les frais de gas
- Vérifier que les contracts sont approuvés
- Vérifier les balances de tokens

### Images ne s'uploadent pas
- Vérifier les credentials Pinata dans backend/.env
- Vérifier que le backend est lancé
- Vérifier les logs du backend

### Frontend ne se connecte pas au backend
- Vérifier que REACT_APP_API_URL dans frontend/.env est correct
- Vérifier que le backend tourne sur le port 5000
- Vérifier les erreurs CORS dans la console

## 📝 Checklist de Déploiement

- [ ] Tous les .env sont configurés
- [ ] Credentials Pinata valides
- [ ] Compte avec assez d'ETH (testnet ou local)
- [ ] Contracts compilés sans erreurs
- [ ] Tests passent
- [ ] Contracts déployés
- [ ] Adresses copiées dans frontend/.env
- [ ] Backend lancé
- [ ] Frontend lancé
- [ ] MetaMask configuré
- [ ] Connexion MetaMask fonctionnelle

Bon développement! 🎉
