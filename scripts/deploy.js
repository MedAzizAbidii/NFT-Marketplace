const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting deployment...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Deploy MarketplaceToken (ERC-20)
  console.log("📦 Deploying MarketplaceToken...");
  const MarketplaceToken = await hre.ethers.getContractFactory("MarketplaceToken");
  const marketplaceToken = await MarketplaceToken.deploy();
  await marketplaceToken.waitForDeployment();
  const tokenAddress = await marketplaceToken.getAddress();
  console.log("✅ MarketplaceToken deployed to:", tokenAddress);

  // Deploy MarketplaceNFT721 (ERC-721)
  console.log("\n📦 Deploying MarketplaceNFT721...");
  const MarketplaceNFT721 = await hre.ethers.getContractFactory("MarketplaceNFT721");
  const marketplaceNFT721 = await MarketplaceNFT721.deploy();
  await marketplaceNFT721.waitForDeployment();
  const nft721Address = await marketplaceNFT721.getAddress();
  console.log("✅ MarketplaceNFT721 deployed to:", nft721Address);

  // Deploy MarketplaceNFT1155 (ERC-1155)
  console.log("\n📦 Deploying MarketplaceNFT1155...");
  const MarketplaceNFT1155 = await hre.ethers.getContractFactory("MarketplaceNFT1155");
  const marketplaceNFT1155 = await MarketplaceNFT1155.deploy();
  await marketplaceNFT1155.waitForDeployment();
  const nft1155Address = await marketplaceNFT1155.getAddress();
  console.log("✅ MarketplaceNFT1155 deployed to:", nft1155Address);

  // Deploy NFTMarketplace
  console.log("\n📦 Deploying NFTMarketplace...");
  const NFTMarketplace = await hre.ethers.getContractFactory("NFTMarketplace");
  const nftMarketplace = await NFTMarketplace.deploy(tokenAddress);
  await nftMarketplace.waitForDeployment();
  const marketplaceAddress = await nftMarketplace.getAddress();
  console.log("✅ NFTMarketplace deployed to:", marketplaceAddress);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      MarketplaceToken: tokenAddress,
      MarketplaceNFT721: nft721Address,
      MarketplaceNFT1155: nft1155Address,
      NFTMarketplace: marketplaceAddress
    }
  };

  const deploymentsDir = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const deploymentFile = path.join(deploymentsDir, `${hre.network.name}.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));

  console.log("\n📄 Deployment info saved to:", deploymentFile);

  // Copy ABIs to frontend
  console.log("\n📋 Copying ABIs to frontend...");
  const artifactsDir = path.join(__dirname, "../artifacts/contracts");
  const frontendContractsDir = path.join(__dirname, "../frontend/src/contracts");

  if (!fs.existsSync(frontendContractsDir)) {
    fs.mkdirSync(frontendContractsDir, { recursive: true });
  }

  const contracts = [
    { name: "MarketplaceToken", file: "MarketplaceToken.sol/MarketplaceToken.json" },
    { name: "MarketplaceNFT721", file: "MarketplaceNFT721.sol/MarketplaceNFT721.json" },
    { name: "MarketplaceNFT1155", file: "MarketplaceNFT1155.sol/MarketplaceNFT1155.json" },
    { name: "NFTMarketplace", file: "NFTMarketplace.sol/NFTMarketplace.json" }
  ];

  for (const contract of contracts) {
    const artifactPath = path.join(artifactsDir, contract.file);
    const destPath = path.join(frontendContractsDir, `${contract.name}.json`);
    
    if (fs.existsSync(artifactPath)) {
      const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
      fs.writeFileSync(destPath, JSON.stringify({ abi: artifact.abi }, null, 2));
      console.log(`✅ ${contract.name} ABI copied`);
    }
  }

  console.log("\n🎉 Deployment completed successfully!\n");
  console.log("📝 Contract Addresses:");
  console.log("   MarketplaceToken:", tokenAddress);
  console.log("   MarketplaceNFT721:", nft721Address);
  console.log("   MarketplaceNFT1155:", nft1155Address);
  console.log("   NFTMarketplace:", marketplaceAddress);
  console.log("\n💡 Update your .env files with these addresses");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
