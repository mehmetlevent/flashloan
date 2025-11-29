import { useState, useEffect } from 'react'
import Head from 'next/head'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useContractRead, useContractWrite } from 'wagmi'
import { Bot, TrendingUp, Activity, DollarSign, Settings, Play, Pause, AlertTriangle } from 'lucide-react'
import toast from 'react-hot-toast'
import DashboardStats from '../components/DashboardStats'
import BotControls from '../components/BotControls'
import TransactionHistory from '../components/TransactionHistory'
import ProfitChart from '../components/ProfitChart'
import LiveOpportunities from '../components/LiveOpportunities'
import { useSocket } from '../hooks/useSocket'
import { formatEther } from 'viem'

const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`

export default function Home() {
  const { address, isConnected } = useAccount()
  const [botStatus, setBotStatus] = useState<'stopped' | 'running' | 'error'>('stopped')
  const [totalProfit, setTotalProfit] = useState('0')
  const [totalTrades, setTotalTrades] = useState(0)
  const [successRate, setSuccessRate] = useState(0)
  
  // WebSocket connection for real-time data
  const { socket, connected } = useSocket()
  
  useEffect(() => {
    if (socket) {
      socket.on('bot-status', (status) => setBotStatus(status))
      socket.on('profit-update', (profit) => setTotalProfit(profit))
      socket.on('trade-completed', (data) => {
        setTotalTrades(prev => prev + 1)
        toast.success(`Arbitraj başarılı! Kâr: ${formatEther(data.profit)} ETH`)
      })
      socket.on('trade-failed', (error) => {
        toast.error(`Arbitraj başarısız: ${error.message}`)
      })
    }
  }, [socket])

  const startBot = async () => {
    try {
      setBotStatus('running')
      socket?.emit('start-bot')
      toast.success('Bot başlatıldı!')
    } catch (error) {
      setBotStatus('error')
      toast.error('Bot başlatılamadı!')
    }
  }

  const stopBot = async () => {
    try {
      setBotStatus('stopped')
      socket?.emit('stop-bot')
      toast.success('Bot durduruldu!')
    } catch (error) {
      toast.error('Bot durdurulamadı!')
    }
  }

  if (!isConnected) {
    return (
      <div className=\"min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center\">
        <Head>
          <title>Flash Loan Arbitrage Bot</title>
          <meta name=\"description\" content=\"Automated DeFi arbitrage trading bot\" />
          <link rel=\"icon\" href=\"/favicon.ico\" />
        </Head>
        
        <div className=\"text-center\">
          <Bot className=\"w-24 h-24 text-primary-600 mx-auto mb-6\" />
          <h1 className=\"text-4xl font-bold text-gray-900 dark:text-white mb-4\">
            Flash Loan Arbitrage Bot
          </h1>
          <p className=\"text-xl text-gray-600 dark:text-gray-400 mb-8 max-w-md mx-auto\">
            Ethereum ve EVM ağlarında otomatik arbitraj işlemleri yapın
          </p>
          <ConnectButton />
        </div>
      </div>
    )
  }

  return (
    <div className=\"min-h-screen bg-gray-50 dark:bg-gray-900\">
      <Head>
        <title>Flash Loan Arbitrage Bot - Dashboard</title>
        <meta name=\"description\" content=\"Monitor your arbitrage bot performance\" />
        <link rel=\"icon\" href=\"/favicon.ico\" />
      </Head>

      {/* Header */}
      <header className=\"bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700\">
        <div className=\"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8\">
          <div className=\"flex justify-between items-center py-6\">
            <div className=\"flex items-center\">
              <Bot className=\"w-8 h-8 text-primary-600 mr-3\" />
              <h1 className=\"text-2xl font-bold text-gray-900 dark:text-white\">
                Arbitrage Bot
              </h1>
              <div className=\"ml-4 flex items-center\">
                <div className={`w-3 h-3 rounded-full ${connected ? 'bg-success-500' : 'bg-danger-500'} mr-2`} />
                <span className=\"text-sm text-gray-600 dark:text-gray-400\">
                  {connected ? 'Bağlı' : 'Bağlantı Kesildi'}
                </span>
              </div>
            </div>
            <div className=\"flex items-center space-x-4\">
              <ConnectButton />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className=\"max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8\">
        {/* Dashboard Stats */}
        <DashboardStats 
          totalProfit={totalProfit}
          totalTrades={totalTrades}
          successRate={successRate}
          botStatus={botStatus}
        />

        {/* Bot Controls */}
        <div className=\"mb-8\">
          <BotControls 
            botStatus={botStatus}
            onStart={startBot}
            onStop={stopBot}
          />
        </div>

        <div className=\"grid grid-cols-1 lg:grid-cols-3 gap-8\">
          {/* Left Column - Charts */}
          <div className=\"lg:col-span-2 space-y-8\">
            <ProfitChart />
            <LiveOpportunities />
          </div>

          {/* Right Column - Transaction History */}
          <div className=\"lg:col-span-1\">
            <TransactionHistory />
          </div>
        </div>
      </main>
    </div>
  )
}