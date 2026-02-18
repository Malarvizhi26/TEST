"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import {
  Users,
  IndianRupee,
  Target,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Activity,
} from "lucide-react"
import { getStaffDashboardKPIs, type StaffDashboardData } from "@/lib/api-client"

const formatCurrency = (value: number) => {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value.toLocaleString()}`
}

export default function StaffDashboardPage() {
  const [data, setData] = useState<StaffDashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const result = await getStaffDashboardKPIs()
      if (result.success && result.data) {
        setData(result.data)
      }
    } catch (err) {
      console.error("Failed to fetch staff dashboard data:", err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div><Skeleton className="h-8 w-64 mb-2" /><Skeleton className="h-4 w-96" /></div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-20" /></CardContent></Card>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card><CardContent className="p-6"><Skeleton className="h-64" /></CardContent></Card>
          <Card><CardContent className="p-6"><Skeleton className="h-64" /></CardContent></Card>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[50vh]">
        <p className="text-muted-foreground">Failed to load dashboard data</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Staff Dashboard</h1>
        <p className="text-muted-foreground">Team overview and collection management</p>
      </div>

      {data.overdueCount > 0 && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <div>
            <p className="font-medium text-amber-900">
              {data.overdueCount} overdue collection{data.overdueCount > 1 ? "s" : ""} need attention
            </p>
            <p className="text-sm text-amber-700">Pending amount: {formatCurrency(data.pendingAmount)}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-blue-100"><Users className="h-5 w-5 text-blue-600" /></div>
              <Badge variant="secondary" className="text-xs">{data.activeAgents} active</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Total Agents</p>
            <p className="text-3xl font-bold">{data.totalAgents}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-emerald-100"><IndianRupee className="h-5 w-5 text-emerald-600" /></div>
              {data.collectionTrend !== 0 && (
                <div className={`flex items-center gap-1 text-xs ${data.collectionTrend >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                  {data.collectionTrend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(data.collectionTrend).toFixed(1)}%
                </div>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Today&apos;s Collection</p>
            <p className="text-3xl font-bold">{formatCurrency(data.todaysCollection)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-purple-100"><Target className="h-5 w-5 text-purple-600" /></div>
            </div>
            <p className="text-sm text-muted-foreground">Monthly Team Target</p>
            <p className="text-3xl font-bold">{formatCurrency(data.teamTarget)}</p>
            <p className="text-xs text-muted-foreground mt-1">Daily: {formatCurrency(data.dailyTeamTarget)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 rounded-lg bg-amber-100"><Clock className="h-5 w-5 text-amber-600" /></div>
              <Badge variant="destructive" className="text-xs">{data.pendingCount}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">Pending Dues</p>
            <p className="text-3xl font-bold">{formatCurrency(data.pendingAmount)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Chart + Agent Performance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Weekly Collection Trend</CardTitle>
            <CardDescription>Daily collections over the past 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.weeklyData.map((day) => {
                const maxAmount = Math.max(...data.weeklyData.map(d => d.amount), 1)
                const percentage = (day.amount / maxAmount) * 100
                return (
                  <div key={day.date} className="flex items-center gap-3">
                    <span className="text-sm font-medium w-10">{day.day}</span>
                    <div className="flex-1"><Progress value={percentage} className="h-6" /></div>
                    <span className="text-sm font-medium w-20 text-right">{formatCurrency(day.amount)}</span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Agent Performance</CardTitle>
            <CardDescription>Today&apos;s progress by agent</CardDescription>
          </CardHeader>
          <CardContent>
            {data.agentPerformance.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No agents found</p>
            ) : (
              <div className="space-y-4">
                {data.agentPerformance.map((agent) => (
                  <div key={agent.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{agent.name}</span>
                        <Badge variant={agent.status === "active" ? "default" : "secondary"} className="text-xs">
                          {agent.status}
                        </Badge>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {formatCurrency(agent.todaysCollection)} / {formatCurrency(agent.dailyTarget)}
                      </span>
                    </div>
                    <Progress value={Math.min(agent.progress, 100)} className="h-2" />
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Area: {agent.area}</span>
                      <span>Assigned: {agent.assignedCount}</span>
                      <span>Done: {agent.completedCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Activities</CardTitle>
          <CardDescription>Latest collection updates from the team</CardDescription>
        </CardHeader>
        <CardContent>
          {data.recentActivities.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No recent activities</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center gap-4 p-3 rounded-lg border">
                  <div className="p-2 rounded-full bg-emerald-100">
                    <Activity className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">
                      by {activity.agent} &middot; {activity.mode} &middot; {new Date(activity.time).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="secondary">{formatCurrency(activity.amount)}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
