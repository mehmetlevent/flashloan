const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 FlashLoanArbitrage kontratı deploy ediliyor...");

  // Aave Pool Addresses Provider adresi (network'e göre değişir)
  const networkName = network.name;
  let poolAddressProvider;

  switch (networkName) {
    case "mainnet":
      poolAddressProvider = "0x2f39d218133AFaB8F2B819B1066c7E434Ad94E9e";
      break;
    case "polygon":
      poolAddressProvider = "0xa97684ead0e402dc232d5a977953df7ecbab3cdb";
      break;
    case "bsc":
      // BSC için alternatif protokol kullanılabilir
      poolAddressProvider = "0x6EAE47ccEFF3c3Ac94971704ccd25C7820121041";
      break;
    default:
      // Hardhat local için mainnet fork kullan
      poolAddressProvider = "0x2f39d218133AFaB8F2B819B1066c7E434Ad94E9e";
  }

  console.log(`📍 Network: ${networkName}`);
  console.log(`📍 Pool Address Provider: ${poolAddressProvider}`);

  // Deploy kontratı
  const [deployer] = await ethers.getSigners();
  console.log(`👤 Deployer: ${deployer.address}`);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log(`💰 Deployer balance: ${ethers.formatEther(balance)} ETH`);

  if (balance === 0n) {
    throw new Error("❌ Deployer'ın ETH bakiyesi yok!");
  }

  const FlashLoanArbitrage = await ethers.getContractFactory("FlashLoanArbitrage");
  
  console.log("⏳ Deploy işlemi başlatılıyor...");
  
  const contract = await FlashLoanArbitrage.deploy(poolAddressProvider);
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  
  console.log(`✅ FlashLoanArbitrage kontratı deploy edildi!`);
  console.log(`📍 Adres: ${contractAddress}`);
  console.log(`🔗 Etherscan: https://etherscan.io/address/${contractAddress}`);
  
  // Contract'ı verify et (mainnet'te)
  if (networkName !== "hardhat" && networkName !== "localhost") {
    console.log("⏳ Kontrat verify ediliyor...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [poolAddressProvider],
      });
      console.log("✅ Kontrat verify edildi!");
    } catch (error) {
      console.log("❌ Verify hatası:", error.message);
    }
  }

  // .env dosyası için bilgi
  console.log("\\n📝 .env dosyanıza ekleyin:");
  console.log(`CONTRACT_ADDRESS=${contractAddress}`);
  
  // Deployer'ı authorized caller olarak ekle
  console.log("⏳ Deployer authorized caller olarak ekleniyor...");
  const tx = await contract.setAuthorizedCaller(deployer.address, true);
  await tx.wait();
  console.log("✅ Deployer authorized!");

  return contractAddress;
}

main()
  .then((address) => {
    console.log(`\\n🎉 Deployment tamamlandı: ${address}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error("❌ Deployment hatası:", error);
    process.exit(1);
  });