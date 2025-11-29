#!/bin/bash

# 🚀 Flash Loan Arbitrage Bot Başlatma Scripti

echo "🔥 Flash Loan Arbitrage Bot başlatılıyor..."

# Renk kodları
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fonksiyonlar
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Node.js kontrolü
if ! command -v node &> /dev/null; then
    print_error "Node.js bulunamadı! Lütfen Node.js v18+ yükleyin."
    exit 1
fi

# .env dosyası kontrolü
if [ ! -f .env ]; then
    print_warning ".env dosyası bulunamadı. .env.example'dan oluşturuluyor..."
    cp .env.example .env
    print_warning "Lütfen .env dosyasını düzenleyin ve tekrar çalıştırın."
    exit 1
fi

# Dependencies kontrolü
print_status "Dependencies kontrol ediliyor..."

if [ ! -d "node_modules" ]; then
    print_status "Ana dependencies yükleniyor..."
    npm install
fi

if [ ! -d "frontend/node_modules" ]; then
    print_status "Frontend dependencies yükleniyor..."
    cd frontend && npm install && cd ..
fi

if [ ! -d "server/node_modules" ]; then
    print_status "Server dependencies yükleniyor..."
    cd server && npm install && cd ..
fi

# Smart contract compile
print_status "Smart contract derleniyor..."
npx hardhat compile

if [ $? -eq 0 ]; then
    print_success "Contract derleme başarılı!"
else
    print_error "Contract derleme başarısız!"
    exit 1
fi

# PM2 kontrolü ve kurulum
if ! command -v pm2 &> /dev/null; then
    print_status "PM2 yükleniyor..."
    npm install -g pm2
fi

# Mevcut PM2 process'leri durdur
print_status "Mevcut process'ler durduruluyor..."
pm2 stop arbitrage-server 2>/dev/null || true
pm2 stop arbitrage-frontend 2>/dev/null || true
pm2 delete arbitrage-server 2>/dev/null || true
pm2 delete arbitrage-frontend 2>/dev/null || true

# Server'ı başlat
print_status "WebSocket server başlatılıyor..."
cd server
pm2 start server.js --name "arbitrage-server"
cd ..

# Frontend'i başlat
print_status "Frontend başlatılıyor..."
cd frontend
pm2 start "npm run dev" --name "arbitrage-frontend"
cd ..

# Status kontrolü
sleep 3
print_status "Process durumları kontrol ediliyor..."

if pm2 describe arbitrage-server | grep -q "online"; then
    print_success "✅ WebSocket Server: ÇALIŞIYOR (Port 3001)"
else
    print_error "❌ WebSocket Server: BAŞARISIZ"
fi

if pm2 describe arbitrage-frontend | grep -q "online"; then
    print_success "✅ Frontend: ÇALIŞIYOR (Port 3000)"
else
    print_error "❌ Frontend: BAŞARISIZ"
fi

# Kullanım bilgileri
echo ""
echo "🎉 Flash Loan Arbitrage Bot başarıyla başlatıldı!"
echo ""
echo "📍 Erişim Adresleri:"
echo "   • Frontend Dashboard: http://localhost:3000"
echo "   • WebSocket Server: http://localhost:3001"
echo "   • Health Check: http://localhost:3001/health"
echo ""
echo "📊 Process Yönetimi:"
echo "   • Durumu görüntüle: pm2 list"
echo "   • Logları izle: pm2 logs"
echo "   • Durdur: pm2 stop all"
echo "   • Yeniden başlat: pm2 restart all"
echo ""
echo "🚨 ÖNEMLİ:"
echo "   • Wallet'ınızı bağlamayı unutmayın!"
echo "   • İlk testleri küçük miktarlarla yapın!"
echo "   • .env dosyanızın doğru doldurulduğundan emin olun!"
echo ""
echo "📚 Detaylı kullanım için: SETUP-GUIDE.md dosyasını okuyun"