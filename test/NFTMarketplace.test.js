const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFTMarketplace", function () {
  let marketplaceToken;
  let nft721;
  let nft1155;
  let marketplace;
  let owner;
  let seller;
  let buyer;

  beforeEach(async function () {
    [owner, seller, buyer] = await ethers.getSigners();

    // Deploy Token
    const MarketplaceToken = await ethers.getContractFactory("MarketplaceToken");
    marketplaceToken = await MarketplaceToken.deploy();
    await marketplaceToken.waitForDeployment();

    // Deploy NFT721
    const MarketplaceNFT721 = await ethers.getContractFactory("MarketplaceNFT721");
    nft721 = await MarketplaceNFT721.deploy();
    await nft721.waitForDeployment();

    // Deploy NFT1155
    const MarketplaceNFT1155 = await ethers.getContractFactory("MarketplaceNFT1155");
    nft1155 = await MarketplaceNFT1155.deploy();
    await nft1155.waitForDeployment();

    // Deploy Marketplace
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await NFTMarketplace.deploy(await marketplaceToken.getAddress());
    await marketplace.waitForDeployment();

    // Setup: Give tokens to buyer
    const tokenAmount = ethers.parseEther("1000");
    await marketplaceToken.transfer(buyer.address, tokenAmount);
  });

  describe("ERC-721 Listing and Purchase", function () {
    it("Should list an ERC-721 NFT for sale", async function () {
      // Mint NFT to seller
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });

      // Approve marketplace
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);

      // List NFT
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      const listing = await marketplace.getListing721(0);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.price).to.equal(price);
      expect(listing.active).to.equal(true);
    });

    it("Should allow buying an ERC-721 NFT", async function () {
      // Mint and list NFT
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);
      
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      // Approve tokens for marketplace
      await marketplaceToken.connect(buyer).approve(
        await marketplace.getAddress(),
        price
      );

      // Buy NFT
      await marketplace.connect(buyer).buyNFT721(0);

      // Verify ownership transfer
      expect(await nft721.ownerOf(1)).to.equal(buyer.address);

      // Verify listing is inactive
      const listing = await marketplace.getListing721(0);
      expect(listing.active).to.equal(false);
    });

    it("Should transfer payment correctly with platform fee", async function () {
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);
      
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      const sellerBalanceBefore = await marketplaceToken.balanceOf(seller.address);
      const ownerBalanceBefore = await marketplaceToken.balanceOf(owner.address);

      await marketplaceToken.connect(buyer).approve(
        await marketplace.getAddress(),
        price
      );
      await marketplace.connect(buyer).buyNFT721(0);

      const sellerBalanceAfter = await marketplaceToken.balanceOf(seller.address);
      const ownerBalanceAfter = await marketplaceToken.balanceOf(owner.address);

      const platformFee = await marketplace.platformFee();
      const expectedFee = (price * platformFee) / BigInt(10000);
      const expectedSellerAmount = price - expectedFee;

      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(expectedSellerAmount);
      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(expectedFee);
    });
  });

  describe("ERC-1155 Listing and Purchase", function () {
    it("Should list an ERC-1155 NFT for sale", async function () {
      // Create token type
      await nft1155.createToken("ipfs://test", 100);

      // Mint to seller
      const mintPrice = await nft1155.mintPrice();
      await nft1155.connect(seller).mint(1, 10, { value: mintPrice * BigInt(10) });

      // Approve marketplace
      await nft1155.connect(seller).setApprovalForAll(await marketplace.getAddress(), true);

      // List NFT
      const pricePerUnit = ethers.parseEther("10");
      await marketplace.connect(seller).listNFT1155(
        await nft1155.getAddress(),
        1,
        5,
        pricePerUnit
      );

      const listing = await marketplace.getListing1155(0);
      expect(listing.seller).to.equal(seller.address);
      expect(listing.amount).to.equal(5);
      expect(listing.pricePerUnit).to.equal(pricePerUnit);
    });

    it("Should allow buying ERC-1155 NFTs", async function () {
      await nft1155.createToken("ipfs://test", 100);
      const mintPrice = await nft1155.mintPrice();
      await nft1155.connect(seller).mint(1, 10, { value: mintPrice * BigInt(10) });
      await nft1155.connect(seller).setApprovalForAll(await marketplace.getAddress(), true);

      const pricePerUnit = ethers.parseEther("10");
      await marketplace.connect(seller).listNFT1155(
        await nft1155.getAddress(),
        1,
        5,
        pricePerUnit
      );

      const buyAmount = 3;
      const totalPrice = pricePerUnit * BigInt(buyAmount);

      await marketplaceToken.connect(buyer).approve(
        await marketplace.getAddress(),
        totalPrice
      );

      await marketplace.connect(buyer).buyNFT1155(0, buyAmount);

      expect(await nft1155.balanceOf(buyer.address, 1)).to.equal(buyAmount);

      const listing = await marketplace.getListing1155(0);
      expect(listing.amount).to.equal(2); // 5 - 3 = 2
      expect(listing.active).to.equal(true);
    });
  });

  describe("Security and Edge Cases", function () {
    it("Should prevent buying your own NFT", async function () {
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);
      
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      await marketplaceToken.connect(seller).approve(
        await marketplace.getAddress(),
        price
      );

      await expect(
        marketplace.connect(seller).buyNFT721(0)
      ).to.be.revertedWith("Cannot buy your own NFT");
    });

    it("Should allow canceling a listing", async function () {
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);
      
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      await marketplace.connect(seller).cancelListing721(0);

      const listing = await marketplace.getListing721(0);
      expect(listing.active).to.equal(false);
    });

    it("Should prevent non-seller from canceling a listing", async function () {
      const mintPrice = await nft721.mintPrice();
      await nft721.connect(seller).mint("ipfs://test", { value: mintPrice });
      await nft721.connect(seller).approve(await marketplace.getAddress(), 1);
      
      const price = ethers.parseEther("100");
      await marketplace.connect(seller).listNFT721(
        await nft721.getAddress(),
        1,
        price
      );

      await expect(
        marketplace.connect(buyer).cancelListing721(0)
      ).to.be.revertedWith("Not the seller");
    });
  });
});
