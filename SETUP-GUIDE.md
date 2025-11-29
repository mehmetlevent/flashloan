# 🚀 Flash Loan Arbitrage Bot - Kapsamlı Kurulum Rehberi

Bu rehber, flash loan arbitraj botunu sıfırdan kurup çalıştırmak için gereken **tüm adımları** detaylı olarak açıklar.

## 📋 Ön Gereksinimler

### 1. Sistem Gereksinimleri
- **Node.js** v18+ ([Download](https://nodejs.org))
- **Git** ([Download](https://git-scm.com))
- **Kod editörü** (VS Code önerilen)
- Minimum **4GB RAM** ve **10GB disk** alanı

### 2. Blockchain Erişimi
- **Alchemy** hesabı ([alchemy.com](https://alchemy.com))
- **Infura** hesabı (alternatif) ([infura.io](https://infura.io))
- **Etherscan** API key ([etherscan.io/apis](https://etherscan.io/apis))

### 3. Cüzdan Gereksinimi
- **Metamask** veya benzeri wallet
- **Minimum 0.1 ETH** (gas ücretleri için)
- **Private key** (dikkatli saklayın!)

---

## 🛠️ Adım 1: Projeyi Klonlama ve Kurulum

### 1.1 Repository'yi Klonlayın
```bash
git clone <your-repo-url>
cd flashloan
```

### 1.2 Ana Bağımlılıkları Yükleyin
```bash
npm install
```

### 1.3 Frontend Bağımlılıklarını Yükleyin
```bash
cd frontend
npm install
cd ..
```

### 1.4 Server Bağımlılıklarını Yükleyin
```bash
cd server
npm install
cd ..
```

---

## 🔑 Adım 2: Çevre Değişkenlerini Ayarlama

### 2.1 Ana .env Dosyası
```bash
cp .env.example .env
```

`.env` dosyasını açın ve aşağıdaki bilgileri doldurun:

```env
# RPC URLs (Alchemy'den alın)
MAINNET_RPC_URL=https://eth-mainnet.alchemyapi.io/v2/YOUR_API_KEY
POLYGON_RPC_URL=https://polygon-mainnet.alchemyapi.io/v2/YOUR_API_KEY
BSC_RPC_URL=https://bsc-dataseed.binance.org

# Private Key (0x olmadan, sadece 64 karakter)
PRIVATE_KEY=your_private_key_without_0x

# API Keys
ETHERSCAN_API_KEY=your_etherscan_api_key
POLYGONSCAN_API_KEY=your_polygonscan_api_key
BSCSCAN_API_KEY=your_bscscan_api_key

# Telegram (Opsiyonel)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### 2.2 Frontend .env.local Dosyası
```bash
cd frontend
cp .env.example .env.local
```

`frontend/.env.local` dosyasına:
```env
NEXT_PUBLIC_ALCHEMY_API_KEY=your_alchemy_api_key
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
NEXT_PUBLIC_CONTRACT_ADDRESS=contract_will_be_deployed
NEXT_PUBLIC_SOCKET_URL=http://localhost:3001
```

---

## 🏗️ Adım 3: Smart Contract'ı Deploy Etme

### 3.1 Testnet'te Test (Önerilen)
```bash
# Goerli testnet için
npx hardhat run scripts/deploy.js --network goerli
```

### 3.2 Mainnet'te Deploy
```bash
# ⚠️ DIKKAT: Gerçek para harcar!
npx hardhat run scripts/deploy.js --network mainnet
```

### 3.3 Contract Adresini Kaydetme
Deploy çıktısından contract adresini kopyalayın:
```
✅ FlashLoanArbitrage kontratı deploy edildi!
📍 Adres: 0x1234567890abcdef1234567890abcdef12345678
```

Bu adresi `frontend/.env.local` dosyasına ekleyin:
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x1234567890abcdef1234567890abcdef12345678
```

---

## 🖥️ Adım 4: Sistem Bileşenlerini Başlatma

### 4.1 WebSocket Sunucuyu Başlatın
```bash
cd server
npm start
```

Konsol çıktısı:
```
🌐 WebSocket sunucu çalışıyor: http://localhost:3001
📊 Health check: http://localhost:3001/health
```

### 4.2 Frontend'i Başlatın (Yeni terminal)
```bash
cd frontend
npm run dev
```

Frontend şu adreste açılır: `http://localhost:3000`

### 4.3 Bot'u Manuel Başlatın (Opsiyonel)
```bash
# Ana klasörde
node scripts/arbitrage-bot.js
```

---

## 🎯 Adım 5: Frontend'ten Bot Kontrolü

### 5.1 Wallet Bağlantısı
1. `http://localhost:3000` adresine gidin
2. **"Connect Wallet"** butonuna tıklayın
3. MetaMask'ı seçin ve hesabınızı bağlayın

### 5.2 Bot'u Başlatma
1. Dashboard'da **"Botu Başlat"** butonuna tıklayın
2. Bot durumunun **"Çalışıyor"** olduğunu kontrol edin
3. Canlı fırsatların taranmaya başladığını görün

### 5.3 Ayarları Yapılandırma
**Ayarlar** sekmesinde:
- **Minimum Kâr**: %0.5 (önerilen)
- **Max Gas Price**: 50 Gwei
- **Slippage Tolerance**: %3
- **Min Loan Amount**: 1 ETH

---

## ⚙️ Adım 6: İleri Seviye Konfigürasyon

### 6.1 PM2 ile Bot Çalıştırma
```bash
# PM2'yi global olarak yükleyin
npm install -g pm2

# Bot'u arka planda çalıştırın
pm2 start scripts/arbitrage-bot.js --name "arbitrage-bot"

# Server'ı da arka planda çalıştırın
cd server
pm2 start server.js --name "arbitrage-server"

# Durumu kontrol edin
pm2 list
pm2 logs arbitrage-bot
```

### 6.2 Nginx Reverse Proxy (Opsiyonel)
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
    
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

---

## 📊 Adım 7: İzleme ve Optimizasyon

### 7.1 Log İzleme
```bash
# Bot logları
pm2 logs arbitrage-bot --lines 50

# Server logları
pm2 logs arbitrage-server --lines 50

# Tüm loglar
pm2 logs --lines 100
```

### 7.2 Performance Metrikleri
- **Health Check**: `http://localhost:3001/health`
- **Stats API**: `http://localhost:3001/api/stats`
- **Frontend Dashboard**: Gerçek zamanlı istatistikler

### 7.3 Telegram Bildirimleri
1. **@BotFather** ile bot oluşturun
2. Bot token'ını `.env` dosyasına ekleyin
3. Chat ID'nizi bulun: `https://api.telegram.org/bot<TOKEN>/getUpdates`

---

## 🔒 Güvenlik Kontrol Listesi

### ✅ Yapılması Gerekenler
- [ ] Private key'i güvenli sakla (hardware wallet önerilen)
- [ ] `.env` dosyalarını `.gitignore`'a ekle
- [ ] Testnet'te kapsamlı test yap
- [ ] Küçük miktarlarla mainnet'te test et
- [ ] Gas limit'lerini optimize et
- [ ] Firewall kurallarını ayarla

### ❌ Yapılmaması Gerekenler
- [ ] Private key'i asla paylaşma
- [ ] Büyük miktarlarla ilk test yapma
- [ ] Public repository'ye hassas bilgi ekleme
- [ ] Güvensiz RPC endpoint'leri kullanma

---

## 🚨 Sorun Giderme

### Bot Başlamıyor
```bash
# Node modules'i temizle ve yeniden yükle
rm -rf node_modules package-lock.json
npm install

# Hardhat'i temizle
npx hardhat clean
npx hardhat compile
```

### WebSocket Bağlantısı Kesildi
```bash
# Server'ı yeniden başlat
pm2 restart arbitrage-server

# Port kullanımını kontrol et
netstat -tulpn | grep 3001
```

### Transaction Başarısız
- Gas price'ı artır
- Slippage tolerance'ı artır
- Network congestion'ı kontrol et
- Contract balance'ını kontrol et

### Low Profit / High Gas
- Minimum profit threshold'u artır
- Gas price limit'ini düşür
- Daha büyük loan amount'ları kullan
- Peak hours'tan kaçın

---

## 📈 Optimizasyon İpuçları

### Kârlılığı Artırma
1. **Multi-chain arbitraj**: Polygon, BSC ekleme
2. **MEV-Boost**: Private mempool kullanımı
3. **Advanced strategies**: Liquidation bot, sandwich attacks
4. **Gas optimization**: Assembly kullanımı

### Risk Yönetimi
1. **Position sizing**: Maksimum loan miktarı belirleme
2. **Stop-loss**: Günlük kayıp limiti
3. **Diversification**: Farklı token pair'leri
4. **Monitoring**: 7/24 uptime tracking

---

## 🤝 Destek ve Topluluk

### Yardım Alın
- **GitHub Issues**: Teknik problemler
- **Discord**: Gerçek zamanlı destek
- **Telegram**: Topluluk sohbeti
- **Documentation**: Detaylı API referansı

### Katkıda Bulunun
- Bug report'ları gönderin
- Feature request'lerde bulunun
- Pull request'ler açın
- Dokumentasyonu geliştirin

---

**⚠️ RİSK UYARISI**: Bu bot gerçek para kaybetme riski taşır. DeFi protokolleri, akıllı kontrat riskleri ve market volatilitesi nedeniyle kayıplar oluşabilir. Kendi sorumluluğunuzda ve anlayabileceğiniz miktarlarda kullanın.

**📚 EĞİTİM AMAÇLI**: Bu proje öncelikle eğitim amaçlıdır. Production'da kullanmadan önce kapsamlı testler yapın ve riskleri anlayın.