"use client"

import { useEffect, useState } from "react"
import { 
  Target, 
  CheckCircle2, 
  Clock, 
  IndianRupee,
  ArrowUpRight,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { getAgentKPIs, type AgentKPIData } from "@/lib/api-client"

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
      <Skeleton className="h-8 w-20 mb-3" />
      <Skeleton className="h-2 w-full" />
      <Skeleton className="h-3 w-32 mt-1" />
    </CardContent>
  </Card>
)

export function AgentKPICards() {
  const [kpiData, setKpiData] = useState<AgentKPIData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getAgentKPIs()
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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <KPICardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
      title: "Today's Target",
      value: formatCurrency(kpiData.todaysTarget),
      collected: formatCurrency(kpiData.todaysCollected),
      progress: (kpiData.todaysCollected / kpiData.todaysTarget) * 100,
      icon: Target,
    },
    {
      title: "Collections Done",
      value: kpiData.collectionsCompleted,
      total: kpiData.totalCollectionsNeeded,
      progress: (kpiData.collectionsCompleted / kpiData.totalCollectionsNeeded) * 100,
      icon: CheckCircle2,
    },
    {
      title: "Pending Visits",
      value: kpiData.pendingVisits,
      description: "Due today",
      icon: Clock,
    },
    {
      title: "This Month",
      value: formatCurrency(kpiData.monthlyCollection),
      change: kpiData.monthlyCollectionTrend,
      icon: IndianRupee,
    },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((kpi, index) => (
        <Card key={index} className="bg-card border-border">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center">
                <kpi.icon className="h-5 w-5 text-accent" />
              </div>
              {kpi.change && (
                <div className="flex items-center gap-1 text-sm font-medium text-green-500">
                  <ArrowUpRight className="h-4 w-4" />
                  {kpi.change}
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{kpi.title}</p>
            <p className="text-2xl font-bold text-card-foreground mt-1">{kpi.value}</p>
            {kpi.progress !== undefined && (
              <div className="mt-3">
                <Progress value={Math.min(kpi.progress, 100)} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  {typeof kpi.collected === "string" ? kpi.collected : `${kpi.value} of ${kpi.total}`} completed
                </p>
              </div>
            )}
            {kpi.description && (
              <p className="text-xs text-muted-foreground mt-2">{kpi.description}</p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
