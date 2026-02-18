"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Users,
  UserCheck,
  Target,
  IndianRupee,
  TrendingUp,
  Trophy,
  Medal,
  Award,
  RefreshCw,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react"
import { getStaffTeamPerformance, type StaffPerformanceData } from "@/lib/api-client"

const formatCurrency = (value: number) => {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value}`
}

export default function StaffTeamPerformancePage() {
  const [data, setData] = useState<StaffPerformanceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getStaffTeamPerformance()
      if (res.success && res.data) setData(res.data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filteredLeaderboard = data?.leaderboard?.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.area.toLowerCase().includes(search.toLowerCase())
  ) ?? []

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-5 w-5 text-yellow-500" />
    if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />
    if (rank === 3) return <Award className="h-5 w-5 text-amber-600" />
    return <span className="text-sm font-medium text-muted-foreground">#{rank}</span>
  }

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">🥇 Gold</Badge>
    if (rank === 2) return <Badge className="bg-gray-100 text-gray-700 border-gray-300">🥈 Silver</Badge>
    if (rank === 3) return <Badge className="bg-amber-100 text-amber-800 border-amber-300">🥉 Bronze</Badge>
    return <Badge variant="outline">#{rank}</Badge>
  }

  const getAchievementColor = (achievement: number) => {
    if (achievement >= 100) return "text-green-600"
    if (achievement >= 75) return "text-blue-600"
    if (achievement >= 50) return "text-yellow-600"
    return "text-red-600"
  }

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-center space-y-3">
          <AlertTriangle className="h-10 w-10 text-yellow-500 mx-auto" />
          <p className="text-muted-foreground">Failed to load performance data</p>
          <Button onClick={fetchData} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" /> Retry
          </Button>
        </div>
      </div>
    )
  }

  const maxWeeklyAmount = Math.max(...(data.weeklyTrend?.map((w) => w.amount) ?? [1]), 1)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Team Performance</h1>
          <p className="text-sm text-muted-foreground">
            Monitor agent performance, rankings, and collection trends
          </p>
        </div>
        <Button onClick={fetchData} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-50">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Agents</p>
                <p className="text-xl font-bold">{data.totalAgents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-50">
                <UserCheck className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active Agents</p>
                <p className="text-xl font-bold">{data.activeAgents}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-50">
                <Target className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Team Target</p>
                <p className="text-xl font-bold">{formatCurrency(data.teamTarget)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-50">
                <IndianRupee className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Monthly Collected</p>
                <p className="text-xl font-bold">{formatCurrency(data.monthlyCollected)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-50">
                <TrendingUp className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Achievement</p>
                <p className={`text-xl font-bold ${getAchievementColor(data.teamAchievement)}`}>
                  {data.teamAchievement.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team Achievement Progress */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Team Achievement</span>
            <span className={`text-sm font-bold ${getAchievementColor(data.teamAchievement)}`}>
              {data.teamAchievement.toFixed(1)}%
            </span>
          </div>
          <Progress value={Math.min(data.teamAchievement, 100)} className="h-3" />
          <div className="flex justify-between mt-1">
            <span className="text-xs text-muted-foreground">
              {formatCurrency(data.monthlyCollected)} collected
            </span>
            <span className="text-xs text-muted-foreground">
              Target: {formatCurrency(data.teamTarget)}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        {/* Leaderboard */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-500" /> Agent Leaderboard
                  </CardTitle>
                  <CardDescription>{filteredLeaderboard.length} agents ranked by collection</CardDescription>
                </div>
                <div className="relative w-56">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search agents..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Rank</TableHead>
                      <TableHead>Agent</TableHead>
                      <TableHead className="text-right">Target</TableHead>
                      <TableHead className="text-right">Collected</TableHead>
                      <TableHead className="text-center">Achievement</TableHead>
                      <TableHead className="text-center">Assigned</TableHead>
                      <TableHead className="text-center">Completed</TableHead>
                      <TableHead className="text-center">Overdue</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLeaderboard.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                          No agents found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLeaderboard.map((agent) => (
                        <TableRow key={agent.id} className={agent.rank <= 3 ? "bg-muted/30" : ""}>
                          <TableCell>
                            <div className="flex items-center justify-center">
                              {getRankIcon(agent.rank)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{agent.name}</p>
                              <p className="text-xs text-muted-foreground">{agent.area}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(agent.target)}
                          </TableCell>
                          <TableCell className="text-right font-bold">
                            {formatCurrency(agent.collected)}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col items-center gap-1">
                              <span className={`text-sm font-bold ${getAchievementColor(agent.achievement)}`}>
                                {agent.achievement.toFixed(1)}%
                              </span>
                              <Progress
                                value={Math.min(agent.achievement, 100)}
                                className="h-1.5 w-16"
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{agent.totalAssigned}</TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                              {agent.completed}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1">
                              {agent.overdue > 0 ? (
                                <>
                                  <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                                  <span className="text-red-600 font-medium">{agent.overdue}</span>
                                </>
                              ) : (
                                <span className="text-muted-foreground">0</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant={agent.status === "active" ? "default" : "secondary"}
                              className={
                                agent.status === "active"
                                  ? "bg-green-100 text-green-700 border-green-300"
                                  : ""
                              }
                            >
                              {agent.status === "active" ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Weekly Trend + Top Performers */}
        <div className="space-y-6">
          {/* Top 3 Podium */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Top Performers</CardTitle>
              <CardDescription>This month&apos;s top 3 agents</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.leaderboard.slice(0, 3).map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30"
                >
                  <div className="flex-shrink-0">{getRankIcon(agent.rank)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{agent.name}</p>
                    <p className="text-xs text-muted-foreground">{agent.area}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{formatCurrency(agent.collected)}</p>
                    <p className={`text-xs font-medium ${getAchievementColor(agent.achievement)}`}>
                      {agent.achievement.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
              {data.leaderboard.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">No data available</p>
              )}
            </CardContent>
          </Card>

          {/* Weekly Trend */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Weekly Trend</CardTitle>
              <CardDescription>Collection trend over recent weeks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.weeklyTrend?.length > 0 ? (
                data.weeklyTrend.map((week, idx) => {
                  const prevAmount = idx > 0 ? data.weeklyTrend[idx - 1].amount : week.amount
                  const trend = week.amount >= prevAmount ? "up" : "down"
                  return (
                    <div key={week.week} className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{week.week}</span>
                          {idx > 0 && (
                            trend === "up" ? (
                              <ArrowUpRight className="h-3.5 w-3.5 text-green-500" />
                            ) : (
                              <ArrowDownRight className="h-3.5 w-3.5 text-red-500" />
                            )
                          )}
                        </div>
                        <span className="text-sm font-bold">{formatCurrency(week.amount)}</span>
                      </div>
                      <Progress
                        value={(week.amount / maxWeeklyAmount) * 100}
                        className="h-2"
                      />
                      <p className="text-xs text-muted-foreground">
                        {week.startDate} — {week.endDate}
                      </p>
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">No trend data</p>
              )}
            </CardContent>
          </Card>

          {/* Team Stats Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between items-center py-1.5 border-b">
                <span className="text-sm text-muted-foreground">Avg per Agent</span>
                <span className="text-sm font-bold">
                  {data.totalAgents > 0
                    ? formatCurrency(data.monthlyCollected / data.totalAgents)
                    : "₹0"}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b">
                <span className="text-sm text-muted-foreground">Active Rate</span>
                <span className="text-sm font-bold">
                  {data.totalAgents > 0
                    ? ((data.activeAgents / data.totalAgents) * 100).toFixed(0)
                    : 0}
                  %
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b">
                <span className="text-sm text-muted-foreground">Total Collections</span>
                <span className="text-sm font-bold">
                  {data.leaderboard.reduce((sum, a) => sum + a.collectionCount, 0)}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-sm text-muted-foreground">Customers Served</span>
                <span className="text-sm font-bold">
                  {data.leaderboard.reduce((sum, a) => sum + a.customersServed, 0)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
