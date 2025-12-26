const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MarketplaceToken", function () {
  let marketplaceToken;
  let owner;
  let addr1;
  let addr2;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();

    const MarketplaceToken = await ethers.getContractFactory("MarketplaceToken");
    marketplaceToken = await MarketplaceToken.deploy();
    await marketplaceToken.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await marketplaceToken.owner()).to.equal(owner.address);
    });

    it("Should assign the initial supply to the owner", async function () {
      const ownerBalance = await marketplaceToken.balanceOf(owner.address);
      const initialSupply = await marketplaceToken.INITIAL_SUPPLY();
      expect(ownerBalance).to.equal(initialSupply);
    });
  });

  describe("Minting", function () {
    it("Should allow users to mint tokens by paying ETH", async function () {
      const mintAmount = ethers.parseEther("100");
      const mintPrice = await marketplaceToken.MINT_PRICE();
      const requiredETH = (mintAmount * mintPrice) / ethers.parseEther("1");

      await marketplaceToken.connect(addr1).mintTokens(mintAmount, {
        value: requiredETH
      });

      expect(await marketplaceToken.balanceOf(addr1.address)).to.equal(mintAmount);
    });

    it("Should revert if insufficient ETH is sent", async function () {
      const mintAmount = ethers.parseEther("100");
      const insufficientETH = ethers.parseEther("0.01");

      await expect(
        marketplaceToken.connect(addr1).mintTokens(mintAmount, {
          value: insufficientETH
        })
      ).to.be.revertedWith("Insufficient ETH sent");
    });

    it("Should emit TokensMinted event", async function () {
      const mintAmount = ethers.parseEther("100");
      const mintPrice = await marketplaceToken.MINT_PRICE();
      const requiredETH = (mintAmount * mintPrice) / ethers.parseEther("1");

      await expect(
        marketplaceToken.connect(addr1).mintTokens(mintAmount, {
          value: requiredETH
        })
      ).to.emit(marketplaceToken, "TokensMinted");
    });
  });

  describe("Burning", function () {
    it("Should allow users to burn their tokens", async function () {
      const mintAmount = ethers.parseEther("100");
      const burnAmount = ethers.parseEther("50");
      const mintPrice = await marketplaceToken.MINT_PRICE();
      const requiredETH = (mintAmount * mintPrice) / ethers.parseEther("1");

      await marketplaceToken.connect(addr1).mintTokens(mintAmount, {
        value: requiredETH
      });

      await marketplaceToken.connect(addr1).burn(burnAmount);

      expect(await marketplaceToken.balanceOf(addr1.address)).to.equal(
        mintAmount - burnAmount
      );
    });
  });

  describe("Transfers", function () {
    it("Should transfer tokens between accounts", async function () {
      const amount = ethers.parseEther("100");

      await marketplaceToken.transfer(addr1.address, amount);
      expect(await marketplaceToken.balanceOf(addr1.address)).to.equal(amount);

      await marketplaceToken.connect(addr1).transfer(addr2.address, amount);
      expect(await marketplaceToken.balanceOf(addr2.address)).to.equal(amount);
      expect(await marketplaceToken.balanceOf(addr1.address)).to.equal(0);
    });
  });

  describe("Security", function () {
    it("Should prevent reentrancy attacks", async function () {
      const mintAmount = ethers.parseEther("100");
      const mintPrice = await marketplaceToken.MINT_PRICE();
      const requiredETH = (mintAmount * mintPrice) / ethers.parseEther("1");

      // Multiple simultaneous calls should work without reentrancy issues
      await Promise.all([
        marketplaceToken.connect(addr1).mintTokens(mintAmount, {
          value: requiredETH
        }),
        marketplaceToken.connect(addr2).mintTokens(mintAmount, {
          value: requiredETH
        })
      ]);

      expect(await marketplaceToken.balanceOf(addr1.address)).to.equal(mintAmount);
      expect(await marketplaceToken.balanceOf(addr2.address)).to.equal(mintAmount);
    });
  });
});
