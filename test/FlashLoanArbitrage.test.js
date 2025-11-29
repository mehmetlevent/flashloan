const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("FlashLoanArbitrage", function () {
  let contract;
  let owner;
  let user;
  let mockToken;
  
  const AAVE_POOL_PROVIDER = "0x2f39d218133AFaB8F2B819B1066c7E434Ad94E9e";
  
  beforeEach(async function () {
    [owner, user] = await ethers.getSigners();
    
    // Mock ERC20 token deploy et
    const MockToken = await ethers.getContractFactory("MockToken");
    mockToken = await MockToken.deploy("Test Token", "TEST", 18);
    await mockToken.waitForDeployment();
    
    // FlashLoanArbitrage kontratını deploy et
    const FlashLoanArbitrage = await ethers.getContractFactory("FlashLoanArbitrage");
    contract = await FlashLoanArbitrage.deploy(AAVE_POOL_PROVIDER);
    await contract.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the owner correctly", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("Should initialize with correct pool provider", async function () {
      expect(await contract.ADDRESSES_PROVIDER()).to.equal(AAVE_POOL_PROVIDER);
    });
  });

  describe("Authorization", function () {
    it("Should allow owner to set authorized callers", async function () {
      await contract.setAuthorizedCaller(user.address, true);
      expect(await contract.authorizedCallers(user.address)).to.be.true;
    });

    it("Should not allow unauthorized users to set callers", async function () {
      await expect(
        contract.connect(user).setAuthorizedCaller(user.address, true)
      ).to.be.revertedWithCustomError(contract, "OwnableUnauthorizedAccount");
    });
  });

  describe("Gas Management", function () {
    it("Should allow owner to set minimum gas left", async function () {
      const newGasLimit = 100000;
      await contract.setMinGasLeft(newGasLimit);
      expect(await contract.minGasLeft()).to.equal(newGasLimit);
    });
  });

  describe("Profit Withdrawal", function () {
    beforeEach(async function () {
      // Kontrata token gönder (test için)
      const amount = ethers.parseEther("10");
      await mockToken.mint(await contract.getAddress(), amount);
    });

    it("Should allow owner to withdraw profits", async function () {
      const contractAddress = await contract.getAddress();
      const initialBalance = await mockToken.balanceOf(contractAddress);
      const withdrawAmount = ethers.parseEther("5");
      
      await contract.withdrawProfit(await mockToken.getAddress(), withdrawAmount);
      
      const finalBalance = await mockToken.balanceOf(contractAddress);
      expect(finalBalance).to.equal(initialBalance - withdrawAmount);
    });

    it("Should not allow withdrawal more than balance", async function () {
      const withdrawAmount = ethers.parseEther("20"); // Bakiyeden fazla
      
      await expect(
        contract.withdrawProfit(await mockToken.getAddress(), withdrawAmount)
      ).to.be.revertedWith("Insufficient balance");
    });
  });

  describe("Emergency Functions", function () {
    it("Should allow emergency withdrawal", async function () {
      const amount = ethers.parseEther("5");
      await mockToken.mint(await contract.getAddress(), amount);
      
      const initialOwnerBalance = await mockToken.balanceOf(owner.address);
      await contract.emergencyWithdraw(await mockToken.getAddress());
      const finalOwnerBalance = await mockToken.balanceOf(owner.address);
      
      expect(finalOwnerBalance - initialOwnerBalance).to.equal(amount);
    });
  });

  describe("Arbitrage Simulation", function () {
    it("Should simulate arbitrage opportunity", async function () {
      const params = {
        tokenA: await mockToken.getAddress(),
        tokenB: await mockToken.getAddress(),
        tokenC: await mockToken.getAddress(),
        dexA: ethers.ZeroAddress,
        dexB: ethers.ZeroAddress,
        dexC: ethers.ZeroAddress,
        minProfitBps: 50
      };
      
      const amount = ethers.parseEther("1");
      
      const [profitable, estimatedProfit] = await contract.simulateArbitrage(
        await mockToken.getAddress(),
        amount,
        params
      );
      
      expect(profitable).to.be.true;
      expect(estimatedProfit).to.be.gt(0);
    });
  });

  describe("Access Control", function () {
    it("Should only allow authorized callers to execute arbitrage", async function () {
      const params = {
        tokenA: await mockToken.getAddress(),
        tokenB: await mockToken.getAddress(),
        tokenC: await mockToken.getAddress(),
        dexA: ethers.ZeroAddress,
        dexB: ethers.ZeroAddress,
        dexC: ethers.ZeroAddress,
        minProfitBps: 50
      };
      
      await expect(
        contract.connect(user).executeArbitrage(
          await mockToken.getAddress(),
          ethers.parseEther("1"),
          params
        )
      ).to.be.revertedWith("Unauthorized");
    });
  });
});

// Mock Token kontratı test için
const MockTokenSource = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockToken is ERC20 {
    uint8 private _decimals;
    
    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_
    ) ERC20(name, symbol) {
        _decimals = decimals_;
    }
    
    function decimals() public view override returns (uint8) {
        return _decimals;
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}
`;

// Mock token kontratını dosyaya yaz
require("fs").writeFileSync(
  require("path").join(__dirname, "../contracts/MockToken.sol"),
  MockTokenSource
);