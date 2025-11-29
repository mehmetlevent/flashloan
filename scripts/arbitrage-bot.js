const { ethers } = require("hardhat");
require("dotenv").config();

// Mainnet contract adresleri
const CONTRACTS = {
  MAINNET: {
    AAVE_POOL_PROVIDER: "0x2f39d218133AFaB8F2B819B1066c7E434Ad94E9e",
    UNISWAP_V2_ROUTER: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D",
    SUSHISWAP_ROUTER: "0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F",
    WETH: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    USDC: "0xA0b86a33E6c9d7a5D1f9C5a9e8a5e3a7a5C7a5e3",
    DAI: "0x6B175474E89094C44Da98b954EedeAC495271d0F"
  }
};

// Minimum kâr eşiği (basis points)
const MIN_PROFIT_BPS = 50; // %0.5

class ArbitrageBot {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(process.env.MAINNET_RPC_URL);
    this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
    this.contract = null;
    this.isRunning = false;
    this.lastBlockNumber = 0;
  }

  async initialize() {
    console.log("🤖 Arbitrage Bot başlatılıyor...");
    
    // Contract'ı deploy et veya mevcut adresi kullan
    const contractAddress = process.env.CONTRACT_ADDRESS;
    
    if (contractAddress) {
      const FlashLoanArbitrage = await ethers.getContractFactory("FlashLoanArbitrage");
      this.contract = FlashLoanArbitrage.attach(contractAddress);
      console.log(`📍 Mevcut kontrat kullanılıyor: ${contractAddress}`);
    } else {
      await this.deployContract();
    }
    
    // Wallet'ı authorize et
    try {
      await this.contract.setAuthorizedCaller(this.wallet.address, true);
      console.log(`✅ Wallet authorize edildi: ${this.wallet.address}`);
    } catch (error) {
      console.log("ℹ️ Wallet zaten authorize edilmiş veya owner");
    }
  }

  async deployContract() {
    console.log("📦 Kontrat deploy ediliyor...");
    
    const FlashLoanArbitrage = await ethers.getContractFactory("FlashLoanArbitrage");
    this.contract = await FlashLoanArbitrage.deploy(CONTRACTS.MAINNET.AAVE_POOL_PROVIDER);
    await this.contract.waitForDeployment();
    
    const address = await this.contract.getAddress();
    console.log(`🚀 Kontrat deploy edildi: ${address}`);
    console.log(`⚠️ .env dosyasına ekleyin: CONTRACT_ADDRESS=${address}`);
  }

  async scanForOpportunities() {
    const currentBlock = await this.provider.getBlockNumber();
    
    if (currentBlock <= this.lastBlockNumber) {
      return;
    }
    
    this.lastBlockNumber = currentBlock;
    
    // Üçgen arbitraj fırsatlarını tara
    const opportunities = await this.findTriangularArbitrageOpportunities();
    
    for (const opportunity of opportunities) {
      if (opportunity.profitable && opportunity.profit > this.calculateMinProfit(opportunity.amount)) {
        await this.executeArbitrage(opportunity);
      }
    }
  }

  async findTriangularArbitrageOpportunities() {
    const opportunities = [];
    
    // Popüler token kombinasyonları
    const tokenSets = [
      {
        tokenA: CONTRACTS.MAINNET.WETH,
        tokenB: CONTRACTS.MAINNET.USDC,
        tokenC: CONTRACTS.MAINNET.DAI
      }
    ];
    
    const amounts = [
      ethers.parseEther("1"),    // 1 ETH
      ethers.parseEther("5"),    // 5 ETH
      ethers.parseEther("10")    // 10 ETH
    ];
    
    for (const tokens of tokenSets) {
      for (const amount of amounts) {
        try {
          const params = {
            tokenA: tokens.tokenA,
            tokenB: tokens.tokenB,
            tokenC: tokens.tokenC,
            dexA: CONTRACTS.MAINNET.UNISWAP_V2_ROUTER,
            dexB: CONTRACTS.MAINNET.SUSHISWAP_ROUTER,
            dexC: CONTRACTS.MAINNET.UNISWAP_V2_ROUTER,
            minProfitBps: MIN_PROFIT_BPS
          };
          
          const [profitable, estimatedProfit] = await this.contract.simulateArbitrage(
            tokens.tokenA,
            amount,
            params
          );
          
          if (profitable) {
            opportunities.push({
              ...params,
              amount,
              profitable,
              profit: estimatedProfit,
              gasEstimate: await this.estimateGasCost(tokens.tokenA, amount, params)
            });
          }
        } catch (error) {
          console.error(`❌ Simülasyon hatası:`, error.message);
        }
      }
    }
    
    return opportunities;
  }

  async executeArbitrage(opportunity) {
    try {
      console.log(`🔄 Arbitraj çalıştırılıyor...`);
      console.log(`💰 Tahmini kâr: ${ethers.formatEther(opportunity.profit)} ETH`);
      
      // Gas fiyatını dinamik olarak ayarla
      const gasPrice = await this.getOptimalGasPrice();
      
      const tx = await this.contract.executeArbitrage(
        opportunity.tokenA,
        opportunity.amount,
        {
          tokenA: opportunity.tokenA,
          tokenB: opportunity.tokenB,
          tokenC: opportunity.tokenC,
          dexA: opportunity.dexA,
          dexB: opportunity.dexB,
          dexC: opportunity.dexC,
          minProfitBps: opportunity.minProfitBps
        },
        {
          gasLimit: 1000000,
          gasPrice: gasPrice,
          maxPriorityFeePerGas: ethers.parseUnits("2", "gwei")
        }
      );
      
      console.log(`📝 İşlem gönderildi: ${tx.hash}`);
      
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log(`✅ Arbitraj başarılı! Gas kullanımı: ${receipt.gasUsed}`);
        await this.logProfit(receipt);
      } else {
        console.log(`❌ İşlem başarısız`);
      }
      
    } catch (error) {
      console.error(`❌ Arbitraj hatası:`, error.message);
    }
  }

  async getOptimalGasPrice() {
    const feeData = await this.provider.getFeeData();
    
    // EIP-1559 priorityFee ayarı
    const baseFee = feeData.gasPrice;
    const maxPriorityFee = ethers.parseUnits("2", "gwei");
    
    return baseFee + maxPriorityFee;
  }

  async estimateGasCost(asset, amount, params) {
    try {
      const gasEstimate = await this.contract.executeArbitrage.estimateGas(
        asset,
        amount,
        params
      );
      
      const gasPrice = await this.getOptimalGasPrice();
      return gasEstimate * gasPrice;
    } catch (error) {
      return ethers.parseEther("0.01"); // Tahmini 0.01 ETH
    }
  }

  calculateMinProfit(amount) {
    // Gas maliyeti + minimum kâr marjı
    const gasMargin = ethers.parseEther("0.005"); // 0.005 ETH
    const profitMargin = (amount * BigInt(MIN_PROFIT_BPS)) / BigInt(10000);
    
    return gasMargin + profitMargin;
  }

  async logProfit(receipt) {
    try {
      const event = receipt.logs.find(log => {
        try {
          return this.contract.interface.parseLog(log).name === "ArbitrageExecuted";
        } catch {
          return false;
        }
      });
      
      if (event) {
        const parsed = this.contract.interface.parseLog(event);
        const profit = ethers.formatEther(parsed.args.profit);
        
        console.log(`💸 Net kâr: ${profit} ETH`);
        
        // Telegram bildirimi (opsiyonel)
        if (process.env.TELEGRAM_BOT_TOKEN) {
          await this.sendTelegramNotification(profit);
        }
      }
    } catch (error) {
      console.error("Log parse hatası:", error.message);
    }
  }

  async sendTelegramNotification(profit) {
    // Telegram bot implementasyonu
    console.log(`📱 Telegram bildirimi: ${profit} ETH kâr elde edildi`);
  }

  async start() {
    await this.initialize();
    
    this.isRunning = true;
    console.log("🏁 Bot çalışmaya başladı...");
    
    // Her 3 saniyede fırsat tara
    const interval = setInterval(async () => {
      if (!this.isRunning) {
        clearInterval(interval);
        return;
      }
      
      try {
        await this.scanForOpportunities();
      } catch (error) {
        console.error("Tarama hatası:", error.message);
      }
    }, 3000);
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      console.log("\\n🛑 Bot durduruluyor...");
      this.isRunning = false;
    });
  }

  stop() {
    this.isRunning = false;
    console.log("⏹️ Bot durduruldu");
  }
}

// Bot'u çalıştır
if (require.main === module) {
  const bot = new ArbitrageBot();
  bot.start().catch(console.error);
}

module.exports = ArbitrageBot;