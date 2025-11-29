import { DollarSign, TrendingUp, Activity, Bot } from 'lucide-react'
import { formatEther } from 'viem'

interface DashboardStatsProps {
  totalProfit: string
  totalTrades: number
  successRate: number
  botStatus: 'stopped' | 'running' | 'error'
}

export default function DashboardStats({ 
  totalProfit, 
  totalTrades, 
  successRate, 
  botStatus 
}: DashboardStatsProps) {
  const stats = [
    {
      title: 'Toplam Kâr',
      value: `${parseFloat(formatEther(BigInt(totalProfit || '0'))).toFixed(4)} ETH`,
      icon: DollarSign,
      color: 'text-success-600',
      bg: 'bg-success-50 dark:bg-success-900/20',
      change: '+12.5%',
      changeType: 'positive' as const
    },
    {
      title: 'Toplam İşlem',
      value: totalTrades.toString(),
      icon: Activity,
      color: 'text-primary-600',
      bg: 'bg-primary-50 dark:bg-primary-900/20',
      change: '+3',
      changeType: 'positive' as const
    },
    {
      title: 'Başarı Oranı',
      value: `${successRate.toFixed(1)}%`,
      icon: TrendingUp,
      color: 'text-warning-600',
      bg: 'bg-warning-50 dark:bg-warning-900/20',
      change: '+2.1%',
      changeType: 'positive' as const
    },
    {
      title: 'Bot Durumu',
      value: botStatus === 'running' ? 'Çalışıyor' : botStatus === 'error' ? 'Hata' : 'Durduruldu',
      icon: Bot,
      color: botStatus === 'running' ? 'text-success-600' : botStatus === 'error' ? 'text-danger-600' : 'text-gray-600',
      bg: botStatus === 'running' ? 'bg-success-50 dark:bg-success-900/20' : botStatus === 'error' ? 'bg-danger-50 dark:bg-danger-900/20' : 'bg-gray-50 dark:bg-gray-800',
      change: '',
      changeType: 'neutral' as const
    }
  ]

  return (
    <div className=\"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8\">
      {stats.map((stat, index) => (
        <div
          key={index}
          className=\"card p-6 hover:shadow-lg transition-shadow duration-200\"
        >
          <div className=\"flex items-center justify-between\">
            <div>
              <p className=\"text-sm font-medium text-gray-600 dark:text-gray-400 mb-1\">
                {stat.title}
              </p>
              <p className=\"text-3xl font-bold text-gray-900 dark:text-white\">
                {stat.value}
              </p>
              {stat.change && (
                <div className=\"flex items-center mt-2\">
                  <span className={`text-sm font-medium ${
                    stat.changeType === 'positive' 
                      ? 'text-success-600' 
                      : stat.changeType === 'negative'
                      ? 'text-danger-600'
                      : 'text-gray-600'
                  }`}>
                    {stat.change}
                  </span>
                  <span className=\"text-xs text-gray-500 ml-1\">
                    son 24 saat
                  </span>
                </div>
              )}
            </div>
            <div className={`p-3 rounded-lg ${stat.bg}`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
          </div>
          
          {/* Status indicator for bot status */}
          {stat.title === 'Bot Durumu' && (
            <div className=\"mt-3 flex items-center\">
              <div className={`w-2 h-2 rounded-full mr-2 ${
                botStatus === 'running' 
                  ? 'bg-success-500 animate-pulse' 
                  : botStatus === 'error'
                  ? 'bg-danger-500'
                  : 'bg-gray-400'
              }`} />
              <span className=\"text-xs text-gray-600 dark:text-gray-400\">
                {botStatus === 'running' ? 'Fırsatlar taranıyor...' : 
                 botStatus === 'error' ? 'Hatalar kontrol ediliyor...' : 
                 'Bekleme durumunda'}
              </span>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}