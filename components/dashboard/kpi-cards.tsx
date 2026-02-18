"use client"

import { useEffect, useState } from "react"
import { 
  Wallet, 
  Users, 
  IndianRupee, 
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { getAdminKPIs, type KPIData } from "@/lib/api-client"
import { Skeleton } from "@/components/ui/skeleton"

const formatCurrency = (value: number) => {
  if (value >= 100000) {
    return `₹${(value / 100000).toFixed(1)}L`
  }
  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(1)}K`
  }
  return `₹${value}`
}

const KPICardSkeleton = () => (
  <Card className="bg-card border-border">
    <CardContent className="p-6">
      <div className="flex items-center justify-between mb-4">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="h-4 w-24 mb-2" />
      <Skeleton className="h-8 w-20 mb-2" />
      <Skeleton className="h-3 w-28" />
    </CardContent>
  </Card>
)

export function KPICards() {
  const [kpiData, setKpiData] = useState<KPIData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getAdminKPIs()
        if (response.success && response.data) {
          setKpiData(response.data)
        } else {
          setError(response.error || "Failed to fetch KPIs")
        }
      } catch (err) {
        setError("Error fetching KPIs")
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchKPIs()
  }, [])

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="bg-card border-border col-span-full">
          <CardContent className="p-6">
            <p className="text-destructive text-sm">{error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!kpiData) return null

  const cards = [
    {
      title: "Total Active Loans",
      value: kpiData.totalActiveLoanss,
      change: kpiData.activeLoansTrend,
      trend: kpiData.activeLoansTrend.startsWith("+") ? "up" : "down",
      icon: Wallet,
      description: "vs last month",
      isNumber: true,
    },
    {
      title: "Total Customers",
      value: kpiData.totalCustomers,
      change: kpiData.customersTrend,
      trend: kpiData.customersTrend.startsWith("+") ? "up" : "down",
      icon: Users,
      description: "vs last month",
      isNumber: true,
    },
    {
      title: "Collections Today",
      value: kpiData.collectionsToday,
      change: kpiData.collectionsTrend,
      trend: kpiData.collectionsTrend.startsWith("+") ? "up" : "down",
      icon: IndianRupee,
      description: "vs yesterday",
      isCurrency: true,
    },
    {
      title: "Disbursements Today",
      value: kpiData.disbursementsToday,
      change: kpiData.disbursementsTrend,
      trend: kpiData.disbursementsTrend.startsWith("+") ? "up" : "down",
      icon: TrendingDown,
      description: "Loans given out",
      isCurrency: true,
      subtitle: "vs yesterday",
    },
    {
      title: "Net Cash Flow",
      value: kpiData.netCashFlow,
      change: kpiData.netCashFlowTrend,
      trend: kpiData.netCashFlowTrend.startsWith("+") ? "up" : "down",
      icon: TrendingUp,
      description: "Collections - Disbursements",
      isCurrency: true,
      subtitle: "vs yesterday",
    },
    {
      title: "Overdue Amount",
      value: kpiData.overdueAmount,
      change: kpiData.overdueAmountTrend,
      trend: kpiData.overdueAmountTrend.startsWith("+") ? "down" : "up",
      icon: TrendingDown,
      description: "vs last week",
      isCurrency: true,
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {cards.map((kpi, index) => (
        <Card key={index} className="bg-white border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${
                index === 0 ? 'bg-blue-50 text-blue-600' :
                index === 1 ? 'bg-emerald-50 text-emerald-600' :
                index === 2 ? 'bg-green-50 text-green-600' :
                index === 3 ? 'bg-red-50 text-red-600' :
                index === 4 ? 'bg-purple-50 text-purple-600' :
                'bg-amber-50 text-amber-600'
              }`}>
                <kpi.icon className="h-6 w-6" />
              </div>
              <div className={`flex items-center gap-1 text-sm font-semibold px-2 py-1 rounded-full ${
                kpi.trend === "up" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
              }`}>
                {kpi.trend === "up" ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {kpi.change}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-600 mb-1">{kpi.title}</p>
              <p className="text-2xl font-bold text-slate-900 mb-1">
                {kpi.isCurrency ? formatCurrency(kpi.value as number) : kpi.value}
              </p>
              <p className="text-xs text-slate-500">{kpi.description}</p>
              {kpi.subtitle && (
                <p className="text-xs text-slate-400 mt-0.5">{kpi.subtitle}</p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
