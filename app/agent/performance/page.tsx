"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Target, 
  TrendingUp, 
  Trophy, 
  Star, 
  IndianRupee, 
  Calendar,
  CheckCircle2,
  Clock,
  Loader2
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts"
import { getAgentKPIs, getCollectionProgress } from "@/lib/api-client"

export default function PerformancePage() {
  const [loading, setLoading] = useState(true)
  const [kpis, setKpis] = useState<any>(null)
  const [progress, setProgress] = useState<any>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    const [kpisRes, progressRes] = await Promise.all([
      getAgentKPIs(),
      getCollectionProgress()
    ])
    
    if (kpisRes.success) setKpis(kpisRes.data)
    if (progressRes.success) setProgress(progressRes.data)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    )
  }

  if (!kpis) {
    return (
      <div className="flex items-center justify-center h-96 text-muted-foreground">
        Failed to load performance data
      </div>
    )
  }

  const monthlyProgress = (kpis.totalCollected / kpis.totalTarget) * 100
  const weeklyProgress = progress?.weeklyProgress || 0
  const successRate = kpis.completionRate || 0
  const ranking = kpis.rank || 0

  const achievements = [
    { title: "Top Performer", description: `Ranked #${ranking} this month`, icon: Trophy, color: "text-yellow-500" },
    { title: "Collections Done", description: `${kpis.collectionsCompleted} of ${kpis.totalCollectionsNeeded}`, icon: CheckCircle2, color: "text-accent" },
    { title: "Efficiency", description: `${kpis.efficiency}% efficiency rate`, icon: Clock, color: "text-blue-500" },
    { title: "Success Rate", description: `${successRate.toFixed(0)}% completion rate`, icon: Star, color: "text-purple-500" },
  ]

  const accentColor = "#10b981"
  const mutedColor = "#e5e7eb"

  const monthlyData = progress?.monthlyData || [
    { month: "Aug", target: 400000, collected: 380000 },
    { month: "Sep", target: 420000, collected: 410000 },
    { month: "Oct", target: 450000, collected: 440000 },
    { month: "Nov", target: 480000, collected: 495000 },
    { month: "Dec", target: 500000, collected: 520000 },
    { month: "Jan", target: kpis.totalTarget, collected: kpis.totalCollected },
  ]

  const weeklyData = progress?.weeklyData || [
    { day: "Mon", collections: 42000 },
    { day: "Tue", collections: 38000 },
    { day: "Wed", collections: 45000 },
    { day: "Thu", collections: 41000 },
    { day: "Fri", collections: 48000 },
    { day: "Sat", collections: 35000 },
    { day: "Sun", collections: 0 },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">My Performance</h1>
          <p className="text-muted-foreground mt-1">Track your collection metrics and achievements</p>
        </div>
        {ranking > 0 && (
          <Badge variant="outline" className="w-fit text-base px-4 py-2">
            <Trophy className="h-4 w-4 mr-2 text-yellow-500" />
            Rank #{ranking}
          </Badge>
        )}
      </div>

      {/* Target Progress Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-accent" />
                Monthly Target
              </span>
              <Badge variant={monthlyProgress >= 100 ? "default" : "secondary"}>
                {monthlyProgress.toFixed(0)}%
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Collected</span>
                <span className="font-semibold">₹{kpis.totalCollected.toLocaleString()}</span>
              </div>
              <Progress value={monthlyProgress} className="h-3" />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Target: ₹{kpis.totalTarget.toLocaleString()}</span>
                <span className={monthlyProgress >= 100 ? "text-accent font-medium" : "text-muted-foreground"}>
                  {monthlyProgress >= 100 
                    ? "Target Achieved!" 
                    : `₹${(kpis.totalTarget - kpis.totalCollected).toLocaleString()} remaining`
                  }
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Target className="h-5 w-5 text-accent" />
                Weekly Target
              </span>
              <Badge variant={weeklyProgress >= 100 ? "default" : "secondary"}>
                {weeklyProgress.toFixed(0)}%
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Collected</span>
                <span className="font-semibold">₹{(progress?.weeklyCollected || 0).toLocaleString()}</span>
              </div>
              <Progress value={weeklyProgress} className="h-3" />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Target: ₹{(progress?.weeklyTarget || 0).toLocaleString()}</span>
                <span className={weeklyProgress >= 100 ? "text-accent font-medium" : "text-muted-foreground"}>
                  {weeklyProgress >= 100 
                    ? "Target Achieved!" 
                    : `₹${((progress?.weeklyTarget || 0) - (progress?.weeklyCollected || 0)).toLocaleString()} remaining`
                  }
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{successRate.toFixed(0)}%</div>
            <p className="text-xs text-muted-foreground mt-1">Collection success</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{kpis.pendingCollections}</div>
            <p className="text-xs text-muted-foreground mt-1">Collections pending</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{kpis.collectionsCompleted}</div>
            <p className="text-xs text-muted-foreground mt-1">Collections done</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Efficiency</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{kpis.efficiency}%</div>
            <p className="text-xs text-muted-foreground mt-1">Performance rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Achievements */}
      <Card>
        <CardHeader>
          <CardTitle>Achievements</CardTitle>
          <CardDescription>Your badges and milestones</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            {achievements.map((achievement, index) => (
              <div key={index} className="flex items-start gap-3 p-4 rounded-lg bg-secondary/50">
                <div className={`${achievement.color}`}>
                  <achievement.icon className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-medium text-foreground">{achievement.title}</h4>
                  <p className="text-sm text-muted-foreground">{achievement.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Performance</CardTitle>
            <CardDescription>Target vs Collection trend</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={mutedColor} />
                  <XAxis dataKey="month" stroke="#888888" fontSize={12} />
                  <YAxis stroke="#888888" fontSize={12} tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toLocaleString()}`, '']}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="target" 
                    stroke={mutedColor}
                    fill={mutedColor}
                    fillOpacity={0.3}
                    name="Target"
                  />
                  <Area 
                    type="monotone" 
                    dataKey="collected" 
                    stroke={accentColor}
                    fill={accentColor}
                    fillOpacity={0.3}
                    name="Collected"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>This Week</CardTitle>
            <CardDescription>Daily collection breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={mutedColor} />
                  <XAxis dataKey="day" stroke="#888888" fontSize={12} />
                  <YAxis stroke="#888888" fontSize={12} tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip 
                    formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Collections']}
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="collections" fill={accentColor} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
