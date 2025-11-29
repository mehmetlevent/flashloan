# 🚀 Flash Loan Arbitrage Bot

Ethereum ve EVM uyumlu ağlarda (BSC, Polygon) **teminatsız kredi (Flash Loan)** kullanarak **üçgen arbitraj** gerçekleştiren DeFi bot.

## ⚡ Özellikler

- **Aave V3** protokolü ile flash loan
- **Üçgen arbitraj** (3 DEX arası)
- **Atomic işlemler** (kâr yoksa geri alma)
- **Gas optimizasyonu** ve dinamik ücretlendirme  
- **Slippage koruması** (max %3)
- **Re-entrancy** güvenlik önlemleri
- **Gerçek zamanlı** fırsat tarama
- **Telegram bildirimleri** (opsiyonel)

## 📋 Gereksinimler

- Node.js v18+
- Hardhat
- Ethereum/Polygon/BSC node erişimi (Alchemy/Infura)
- Minimum 0.1 ETH (gas ücretleri için)

## 🛠️ Kurulum

1. **Bağımlılıkları yükle:**
```bash
npm install
```

2. **Çevre değişkenlerini ayarla:**
```bash
cp .env.example .env
# .env dosyasını düzenle
```

3. **Kontratı derle:**
```bash
npx hardhat compile
```

4. **Testleri çalıştır:**
```bash
npx hardhat test
```

## 🚀 Deployment

### Local Test Network
```bash
# Hardhat node başlat (ayrı terminalde)
npx hardhat node

# Kontratı deploy et
npx hardhat run scripts/deploy.js --network localhost
```

### Mainnet
```bash
npx hardhat run scripts/deploy.js --network mainnet
```

### Polygon
```bash
npx hardhat run scripts/deploy.js --network polygon
```

## 🤖 Bot Kullanımı

### Manuel Başlatma
```bash
node scripts/arbitrage-bot.js
```

### PM2 ile Arka Plan Çalıştırma
```bash
npm install -g pm2
pm2 start scripts/arbitrage-bot.js --name "arbitrage-bot"
pm2 logs arbitrage-bot
```

## 💰 Arbitraj Stratejisi

Bot şu şekilde çalışır:

1. **Fırsat Tarama**: Her 3 saniyede DEX'lerdeki fiyat farklarını kontrol eder
2. **Kârlılık Hesabı**: Gas maliyetleri + minimum kâr marjını hesaplar
3. **Flash Loan**: Aave'den teminatsız kredi alır
4. **Üçgen Arbitraj**:
   ```
   ETH → USDC (Uniswap)
   USDC → DAI (Sushiswap) 
   DAI → ETH (Uniswap)
   ```
5. **Kâr Kontrolü**: Net kâr varsa işlemi tamamlar
6. **Kredi İadesi**: Flash loan'ı faizi ile geri öder

## ⚙️ Parametreler

### Gas Optimizasyonu
- **Max Gas Limit**: 1,000,000
- **Priority Fee**: 2 gwei
- **Slippage**: %3 maksimum

### Kârlılık
- **Minimum Kâr**: %0.5 (50 basis points)
- **Gas Rezervi**: 50,000 gas

### Güvenlik
- **ReentrancyGuard**: Tekrarlı saldırı koruması
- **Ownable**: Sadece owner erişimi
- **SafeERC20**: Güvenli token transferleri

## 📊 Izleme

### Log Formatı
```
🤖 Arbitrage Bot başlatılıyor...
📍 Mevcut kontrat: 0x...
🔄 Arbitraj çalıştırılıyor...
💰 Tahmini kâr: 0.05 ETH
✅ Arbitraj başarılı! Gas kullanımı: 450,000
💸 Net kâr: 0.035 ETH
```

### Telegram Bildirimleri
```env
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

## 🔐 Güvenlik

### Akıllı Kontrat
- ✅ **ReentrancyGuard** - Tekrarlı saldırı koruması
- ✅ **Ownable** - Yetkilendirme kontrolü  
- ✅ **SafeERC20** - Güvenli token işlemleri
- ✅ **Gas limiti** kontrolü
- ✅ **Slippage** koruması

### Özel Anahtar Güvenliği
- 🔒 `.env` dosyasını asla paylaşmayın
- 🔒 Mainnet'te küçük miktarlarla test edin
- 🔒 Hardware wallet kullanımı önerilir

## 💡 Optimizasyon İpuçları

### Gas Tasarrufu
- Assembly kullanımı (Yul)
- Batch işlemler
- Optimal DEX sıralaması

### Kârlılık Artırma
- Daha fazla token çifti ekleme
- MEV-Boost entegrasyonu
- Private mempool kullanımı

## ⚠️ Risk Uyarıları

1. **Impermanent Loss**: DEX'lerdeki ani fiyat değişimleri
2. **Front-running**: MEV botlarının önden geçmesi  
3. **Gas Spike**: Yüksek gas ücretlerinde zarar
4. **Smart Contract Risk**: Kod hatalarından kaynaklı kayıplar
5. **Market Risk**: Aşırı volatilite dönemlerinde kayıp

## 📈 Örnek Kârlılık

Tipik arbitraj fırsatlarında:
- **Düşük volatilite**: %0.1 - %0.5 kâr
- **Orta volatilite**: %0.5 - %2.0 kâr  
- **Yüksek volatilite**: %2.0 - %10.0 kâr

*Gas maliyetleri (0.005 - 0.02 ETH) düşüldükten sonra net kâr.*

## 🛡️ Lisans

MIT License - Sadece eğitim amaçlı kullanım için.

**⚠️ DİKKAT**: Bu bot gerçek para kaybetme riski taşır. Kendi sorumluluğunuzda kullanın!