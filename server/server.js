const express = require('express')
const http = require('http')
const socketIo = require('socket.io')
const cors = require('cors')
require('dotenv').config()

const app = express()
const server = http.createServer(app)

// CORS ayarları
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}))

const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
})

// Bot durumu
let botState = {
  isRunning: false,
  totalProfit: '0',
  totalTrades: 0,
  successfulTrades: 0,
  lastError: null
}

// Arbitraj bot referansı
let arbitrageBot = null

// Socket.IO bağlantı yönetimi
io.on('connection', (socket) => {
  console.log(`🔗 Yeni client bağlandı: ${socket.id}`)

  // İlk bağlantıda bot durumunu gönder
  socket.emit('bot-status', botState.isRunning ? 'running' : 'stopped')
  socket.emit('profit-update', botState.totalProfit)

  // Bot başlatma
  socket.on('start-bot', async () => {
    try {
      if (!botState.isRunning) {
        console.log('🚀 Bot başlatılıyor...')
        
        // Arbitraj bot'unu import et ve başlat
        const ArbitrageBot = require('../scripts/arbitrage-bot')
        arbitrageBot = new ArbitrageBot()
        
        // Bot event'lerini dinle
        setupBotListeners(arbitrageBot, socket)
        
        await arbitrageBot.start()
        
        botState.isRunning = true
        botState.lastError = null
        
        // Tüm client'lara durum güncellemesini gönder
        io.emit('bot-status', 'running')
        
        console.log('✅ Bot başarıyla başlatıldı')
      }
    } catch (error) {
      console.error('❌ Bot başlatma hatası:', error)
      botState.lastError = error.message
      io.emit('bot-status', 'error')
      socket.emit('error', { message: 'Bot başlatılamadı', error: error.message })
    }
  })

  // Bot durdurma
  socket.on('stop-bot', () => {
    try {
      if (botState.isRunning && arbitrageBot) {
        console.log('🛑 Bot durduruluyor...')
        
        arbitrageBot.stop()
        arbitrageBot = null
        
        botState.isRunning = false
        botState.lastError = null
        
        // Tüm client'lara durum güncellemesini gönder
        io.emit('bot-status', 'stopped')
        
        console.log('⏹️ Bot başarıyla durduruldu')
      }
    } catch (error) {
      console.error('❌ Bot durdurma hatası:', error)
      socket.emit('error', { message: 'Bot durdurulamadı', error: error.message })
    }
  })

  // Bot ayarları güncelleme
  socket.on('update-settings', (settings) => {
    console.log('⚙️ Bot ayarları güncelleniyor:', settings)
    // Ayarları bot'a aktar
    if (arbitrageBot) {
      arbitrageBot.updateSettings(settings)
    }
    socket.emit('settings-updated', settings)
  })

  // Client bağlantısı kesildiğinde
  socket.on('disconnect', () => {
    console.log(`🔌 Client bağlantısı kesildi: ${socket.id}`)
  })
})

// Bot event listener'larını ayarla
function setupBotListeners(bot, socket) {
  // Kâr güncellemesi
  bot.on('profit-update', (profit) => {
    botState.totalProfit = profit
    io.emit('profit-update', profit)
  })

  // İşlem tamamlandı
  bot.on('trade-completed', (tradeData) => {
    botState.totalTrades++
    botState.successfulTrades++
    
    io.emit('trade-completed', {
      ...tradeData,
      timestamp: new Date().toISOString()
    })
    
    console.log(`✅ İşlem tamamlandı: ${tradeData.profit} ETH kâr`)
  })

  // İşlem başarısız
  bot.on('trade-failed', (error) => {
    botState.totalTrades++
    
    io.emit('trade-failed', {
      message: error.message,
      timestamp: new Date().toISOString()
    })
    
    console.log(`❌ İşlem başarısız: ${error.message}`)
  })

  // Fırsat bulundu
  bot.on('opportunity-found', (opportunity) => {
    io.emit('opportunity-found', {
      ...opportunity,
      timestamp: new Date().toISOString()
    })
  })

  // Bot hatası
  bot.on('error', (error) => {
    botState.lastError = error.message
    io.emit('bot-status', 'error')
    io.emit('error', { message: error.message })
    
    console.error('🚨 Bot hatası:', error.message)
  })
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    bot: {
      isRunning: botState.isRunning,
      totalProfit: botState.totalProfit,
      totalTrades: botState.totalTrades,
      successRate: botState.totalTrades > 0 ? (botState.successfulTrades / botState.totalTrades * 100).toFixed(2) : 0,
      lastError: botState.lastError
    },
    timestamp: new Date().toISOString()
  })
})

// Bot istatistikleri endpoint
app.get('/api/stats', (req, res) => {
  res.json({
    totalProfit: botState.totalProfit,
    totalTrades: botState.totalTrades,
    successfulTrades: botState.successfulTrades,
    failedTrades: botState.totalTrades - botState.successfulTrades,
    successRate: botState.totalTrades > 0 ? (botState.successfulTrades / botState.totalTrades * 100).toFixed(2) : 0,
    isRunning: botState.isRunning,
    lastError: botState.lastError,
    uptime: process.uptime()
  })
})

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM alındı, sunucu kapatılıyor...')
  
  if (arbitrageBot) {
    arbitrageBot.stop()
  }
  
  server.close(() => {
    console.log('✅ Sunucu başarıyla kapatıldı')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  console.log('🛑 SIGINT alındı, sunucu kapatılıyor...')
  
  if (arbitrageBot) {
    arbitrageBot.stop()
  }
  
  server.close(() => {
    console.log('✅ Sunucu başarıyla kapatıldı')
    process.exit(0)
  })
})

const PORT = process.env.PORT || 3001

server.listen(PORT, () => {
  console.log(`🌐 WebSocket sunucu çalışıyor: http://localhost:${PORT}`)
  console.log(`📊 Health check: http://localhost:${PORT}/health`)
  console.log(`📈 Stats API: http://localhost:${PORT}/api/stats`)
})