"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  IndianRupee,
  TrendingUp,
  Target,
  BarChart3,
  Users,
  MapPin,
  RefreshCw,
  Calendar,
} from "lucide-react"
import { getStaffCollectionReports, type StaffReportData } from "@/lib/api-client"

const formatCurrency = (value: number) => {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value.toLocaleString()}`
}

export default function CollectionReportsPage() {
  const [data, setData] = useState<StaffReportData | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState("month")
  const [activeTab, setActiveTab] = useState("trend")

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const result = await getStaffCollectionReports(period)
      if (result.success && result.data) {
        setData(result.data)
      }
    } catch (err) {
      console.error("Failed to fetch reports:", err)
    } finally {
      setLoading(false)
    }
  }, [period])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <Card key={i}><CardContent className="p-6"><Skeleton className="h-16" /></CardContent></Card>)}
        </div>
        <Card><CardContent className="p-6"><Skeleton className="h-80" /></CardContent></Card>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-muted-foreground">Failed to load report data</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Collection Reports</h1>
          <p className="text-muted-foreground">Analyze collection trends and team performance</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-36">
              <Calendar className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="quarter">This Quarter</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <IndianRupee className="h-4 w-4 text-emerald-600" />
              <p className="text-sm text-muted-foreground">Total Collected</p>
            </div>
            <p className="text-2xl font-bold">{formatCurrency(data.totalCollected)}</p>
            <p className="text-xs text-muted-foreground">{data.totalCount} transactions</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-purple-600" />
              <p className="text-sm text-muted-foreground">Team Target</p>
            </div>
            <p className="text-2xl font-bold">{formatCurrency(data.teamTarget)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              <p className="text-sm text-muted-foreground">Achievement</p>
            </div>
            <p className="text-2xl font-bold">{data.achievement}%</p>
            <Progress value={Math.min(data.achievement, 100)} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-4 w-4 text-amber-600" />
              <p className="text-sm text-muted-foreground">Daily Average</p>
            </div>
            <p className="text-2xl font-bold">
              {formatCurrency(data.dailyTrend.length > 0 ? data.totalCollected / data.dailyTrend.length : 0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="trend">Daily Trend</TabsTrigger>
          <TabsTrigger value="agents">Agent-wise</TabsTrigger>
          <TabsTrigger value="area">Area-wise</TabsTrigger>
          <TabsTrigger value="modes">Payment Modes</TabsTrigger>
        </TabsList>

        {/* Daily Trend Tab */}
        <TabsContent value="trend" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Daily Collection Trend</CardTitle>
              <CardDescription>Collection amounts per day</CardDescription>
            </CardHeader>
            <CardContent>
              {data.dailyTrend.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No data available for this period</p>
              ) : (
                <div className="space-y-2">
                  {data.dailyTrend.map((day) => {
                    const maxAmount = Math.max(...data.dailyTrend.map(d => d.amount), 1)
                    const percentage = (day.amount / maxAmount) * 100
                    return (
                      <div key={day.date} className="flex items-center gap-3">
                        <span className="text-xs font-medium w-16 text-muted-foreground">{day.day}</span>
                        <div className="flex-1">
                          <div className="relative">
                            <Progress value={percentage} className="h-7" />
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-medium">
                              {day.count > 0 ? `${day.count} txn` : ""}
                            </span>
                          </div>
                        </div>
                        <span className="text-sm font-medium w-20 text-right">{formatCurrency(day.amount)}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agent-wise Tab */}
        <TabsContent value="agents" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Agent-wise Collection</CardTitle>
              <CardDescription>Individual agent performance for the selected period</CardDescription>
            </CardHeader>
            <CardContent>
              {data.agentData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No agent data available</p>
              ) : (
                <div className="divide-y">
                  <div className="grid grid-cols-6 gap-4 pb-3 text-xs font-medium text-muted-foreground">
                    <span>Agent</span>
                    <span>Area</span>
                    <span>Collected</span>
                    <span>Transactions</span>
                    <span>Target</span>
                    <span>Achievement</span>
                  </div>
                  {data.agentData.map((agent) => (
                    <div key={agent.id} className="grid grid-cols-6 gap-4 py-3 items-center">
                      <div>
                        <p className="text-sm font-medium">{agent.name}</p>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {agent.area}
                      </div>
                      <p className="text-sm font-semibold">{formatCurrency(agent.totalCollected)}</p>
                      <p className="text-sm">{agent.count}</p>
                      <p className="text-sm text-muted-foreground">{formatCurrency(agent.target)}</p>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(agent.achievement, 100)} className="h-2 flex-1" />
                        <span className={`text-xs font-medium ${agent.achievement >= 80 ? "text-emerald-600" : agent.achievement >= 50 ? "text-amber-600" : "text-red-600"}`}>
                          {agent.achievement}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Area-wise Tab */}
        <TabsContent value="area" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Area-wise Collection</CardTitle>
              <CardDescription>Collection breakdown by geographic area</CardDescription>
            </CardHeader>
            <CardContent>
              {data.areaData.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No area data available</p>
              ) : (
                <div className="space-y-4">
                  {data.areaData.map((area) => {
                    const maxArea = Math.max(...data.areaData.map(a => a.totalCollected), 1)
                    const percentage = (area.totalCollected / maxArea) * 100
                    return (
                      <div key={area.area} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{area.area}</span>
                            <Badge variant="secondary" className="text-xs">
                              <Users className="h-3 w-3 mr-1" />
                              {area.agents} agent{area.agents > 1 ? "s" : ""}
                            </Badge>
                          </div>
                          <span className="font-semibold">{formatCurrency(area.totalCollected)}</span>
                        </div>
                        <Progress value={percentage} className="h-3" />
                        <p className="text-xs text-muted-foreground">{area.count} transactions</p>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Payment Modes Tab */}
        <TabsContent value="modes" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Payment Mode Distribution</CardTitle>
              <CardDescription>Collections by payment method</CardDescription>
            </CardHeader>
            <CardContent>
              {data.paymentModes.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No payment data available</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-3">
                    {data.paymentModes.map((mode) => {
                      const percentage = data.totalCollected > 0 ? (mode.amount / data.totalCollected) * 100 : 0
                      const modeLabel = mode.mode === "bank_transfer" ? "Bank Transfer" : mode.mode.charAt(0).toUpperCase() + mode.mode.slice(1)
                      return (
                        <div key={mode.mode} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">{modeLabel}</span>
                            <span className="text-sm font-semibold">{formatCurrency(mode.amount)}</span>
                          </div>
                          <Progress value={percentage} className="h-3" />
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{mode.count} transactions</span>
                            <span>{percentage.toFixed(1)}%</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex flex-col items-center justify-center">
                    <div className="text-center space-y-2">
                      <IndianRupee className="mx-auto h-12 w-12 text-muted-foreground" />
                      <p className="text-3xl font-bold">{formatCurrency(data.totalCollected)}</p>
                      <p className="text-sm text-muted-foreground">Total Collections</p>
                      <p className="text-sm text-muted-foreground">{data.totalCount} transactions</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
