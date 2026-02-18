"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
import { IndianRupee, Target, CheckCircle2, Clock, TrendingUp, Calendar } from "lucide-react"
import { getRecentPayments } from "@/lib/api-client"

const todayStats = {
  target: 50000,
  collected: 35200,
  pending: 14800,
  visits: 12,
  completed: 8,
  remaining: 4,
}

const todayCollections = [
  {
    id: "TXN001",
    time: "09:30 AM",
    customerName: "Rajesh Kumar",
    loanId: "LN001",
    amount: 5500,
    mode: "Cash",
    status: "completed",
  },
  {
    id: "TXN002",
    time: "10:15 AM",
    customerName: "Priya Sharma",
    loanId: "LN002",
    amount: 7200,
    mode: "UPI",
    status: "completed",
  },
  {
    id: "TXN003",
    time: "11:00 AM",
    customerName: "Mohammed Ali",
    loanId: "LN003",
    amount: 4200,
    mode: "Cash",
    status: "completed",
  },
  {
    id: "TXN004",
    time: "11:45 AM",
    customerName: "Lakshmi Devi",
    loanId: "LN004",
    amount: 6100,
    mode: "Bank Transfer",
    status: "completed",
  },
  {
    id: "TXN005",
    time: "12:30 PM",
    customerName: "Venkat Rao",
    loanId: "LN005",
    amount: 4500,
    mode: "Cash",
    status: "completed",
  },
  {
    id: "TXN006",
    time: "02:00 PM",
    customerName: "Anita Singh",
    loanId: "LN006",
    amount: 3800,
    mode: "UPI",
    status: "completed",
  },
  {
    id: "TXN007",
    time: "03:15 PM",
    customerName: "Suresh Reddy",
    loanId: "LN007",
    amount: 3900,
    mode: "Cash",
    status: "completed",
  },
  {
    id: "TXN008",
    time: "04:00 PM",
    customerName: "Kavitha Nair",
    loanId: "LN008",
    amount: 0,
    mode: "-",
    status: "pending",
  },
]

const modeBreakdown = [
  { mode: "Cash", amount: 18100, count: 4, percentage: 51 },
  { mode: "UPI", amount: 11000, count: 2, percentage: 31 },
  { mode: "Bank Transfer", amount: 6100, count: 1, percentage: 18 },
]

export default function TodaySummaryPage() {
  const [currentTime, setCurrentTime] = useState('')
  const [today, setToday] = useState('')
  const [mounted, setMounted] = useState(false)
  const [todayCollections, setTodayCollections] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [todayStats, setTodayStats] = useState({
    target: 50000,
    collected: 0,
    pending: 50000,
    visits: 0,
    completed: 0,
    remaining: 0,
  })
  
  useEffect(() => {
    setMounted(true)
    setToday(new Date().toLocaleDateString('en-IN', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }))
    setCurrentTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }))
    
    // Fetch real payment data
    const fetchData = async () => {
      try {
        console.log('[Summary] Fetching payments...')
        const result = await getRecentPayments()
        console.log('[Summary] API Response:', result)
        
        if (result.success && result.data) {
          console.log('[Summary] Payments data:', result.data)
          setTodayCollections(result.data)
          
          // Calculate stats from real data
          const totalCollected = result.data.reduce((sum: number, payment: any) => sum + (payment.amount || 0), 0)
          const completedCount = result.data.filter((p: any) => p.amount > 0).length
          const totalVisits = result.data.length
          
          console.log('[Summary] Calculated stats:', { totalCollected, completedCount, totalVisits })
          
          setTodayStats({
            target: 50000,
            collected: totalCollected,
            pending: 50000 - totalCollected,
            visits: totalVisits,
            completed: completedCount,
            remaining: totalVisits - completedCount,
          })
        } else {
          console.error('[Summary] API Error:', result.error)
        }
      } catch (error) {
        console.error('[Summary] Exception:', error)
      } finally {
        setLoading(false)
      }
    }
    
    fetchData()
  }, [])
  
  const progressPercentage = (todayStats.collected / todayStats.target) * 100

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Today's Summary</h1>
          <p className="text-muted-foreground mt-1 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            {mounted ? today : ''}
          </p>
        </div>
        <Badge variant="outline" className="w-fit text-base px-4 py-2">
          <Clock className="h-4 w-4 mr-2" />
          {mounted ? `Last updated: ${currentTime}` : ''}
        </Badge>
      </div>

      {/* Target Progress */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-accent" />
            Daily Target Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-4xl font-bold text-foreground">₹{todayStats.collected.toLocaleString()}</p>
                <p className="text-muted-foreground">of ₹{todayStats.target.toLocaleString()} target</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-accent">{progressPercentage.toFixed(0)}%</p>
                <p className="text-sm text-muted-foreground">achieved</p>
              </div>
            </div>
            <Progress value={progressPercentage} className="h-4" />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">₹{todayStats.pending.toLocaleString()} remaining</span>
              <span className="text-accent font-medium">
                {progressPercentage >= 100 ? "Target Achieved!" : `${(100 - progressPercentage).toFixed(0)}% to go`}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Collected</CardTitle>
            <IndianRupee className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">₹{todayStats.collected.toLocaleString()}</div>
            <div className="flex items-center gap-1 mt-1">
              <TrendingUp className="h-3 w-3 text-accent" />
              <span className="text-xs text-accent">+12% vs yesterday</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Visits Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{todayStats.completed}/{todayStats.visits}</div>
            <p className="text-xs text-muted-foreground mt-1">{todayStats.remaining} remaining</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
            <Target className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {todayStats.visits > 0 ? ((todayStats.completed / todayStats.visits) * 100).toFixed(0) : 0}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Collection success</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Collection</CardTitle>
            <IndianRupee className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              ₹{todayStats.completed > 0 ? (todayStats.collected / todayStats.completed).toLocaleString(undefined, { maximumFractionDigits: 0 }) : 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Per collection</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Collection Mode Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Payment Mode Breakdown</CardTitle>
            <CardDescription>Collection by payment method</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {modeBreakdown.map((item) => (
              <div key={item.mode} className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{item.mode}</span>
                  <span className="text-muted-foreground">₹{item.amount.toLocaleString()} ({item.count})</span>
                </div>
                <Progress value={item.percentage} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Today's Collections Table */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Today's Collections</CardTitle>
            <CardDescription>All payments collected today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Loan ID</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Mode</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    [...Array(3)].map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      </TableRow>
                    ))
                  ) : todayCollections.length > 0 ? (
                    todayCollections.map((collection) => (
                      <TableRow key={collection.id}>
                        <TableCell className="text-muted-foreground">{collection.time}</TableCell>
                        <TableCell className="font-medium">{collection.customerName}</TableCell>
                        <TableCell>{collection.loanId}</TableCell>
                        <TableCell>
                          {collection.amount > 0 ? `₹${collection.amount.toLocaleString()}` : "-"}
                        </TableCell>
                        <TableCell>{collection.mode}</TableCell>
                        <TableCell>
                          <Badge variant={collection.amount > 0 ? "default" : "secondary"}>
                            {collection.amount > 0 ? "Collected" : "Pending"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No collections recorded today
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
