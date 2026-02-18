"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Calendar, TrendingUp, TrendingDown, IndianRupee, Users, Target, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { getRepaymentStats, type RepaymentStats } from "@/lib/api-client"

export function RepaymentStats() {
  const [stats, setStats] = useState<RepaymentStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState("30")
  const [loanId, setLoanId] = useState("")
  const [collectorId, setCollectorId] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    fetchStats()
  }, [dateRange, loanId, collectorId])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const params: {
        loan_id?: number
        date_from?: string
        date_to?: string
        collected_by?: number
      } = {}

      if (dateRange !== "all") {
        const endDate = new Date()
        const startDate = new Date()
        startDate.setDate(endDate.getDate() - parseInt(dateRange))
        params.date_from = startDate.toISOString().split('T')[0]
        params.date_to = endDate.toISOString().split('T')[0]
      }
      if (loanId) params.loan_id = parseInt(loanId)
      if (collectorId) params.collected_by = parseInt(collectorId)

      const response = await getRepaymentStats(params)
      if (response.success && response.data) {
        setStats(response.data)
      } else {
        toast({
          title: "Error",
          description: response.error || "Failed to fetch repayment statistics",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch repayment statistics",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const getPaymentMethodColor = (method: string) => {
    const colors = {
      cash: "bg-green-500",
      bank_transfer: "bg-blue-500",
      cheque: "bg-yellow-500",
      online: "bg-purple-500",
      upi: "bg-indigo-500"
    }
    return colors[method as keyof typeof colors] || "bg-gray-500"
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!stats) return null

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Repayment Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div>
              <Label htmlFor="dateRange">Date Range</Label>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                  <SelectItem value="all">All time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="loanId">Loan ID (Optional)</Label>
              <Input
                id="loanId"
                value={loanId}
                onChange={(e) => setLoanId(e.target.value)}
                placeholder="Filter by loan ID"
                className="w-40"
              />
            </div>
            <div>
              <Label htmlFor="collectorId">Collector ID (Optional)</Label>
              <Input
                id="collectorId"
                value={collectorId}
                onChange={(e) => setCollectorId(e.target.value)}
                placeholder="Filter by collector"
                className="w-40"
              />
            </div>
            <Button onClick={fetchStats} className="mt-6">
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Repayments</p>
                <p className="text-2xl font-bold">{stats.total_repayments}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Collected</p>
                <p className="text-2xl font-bold text-green-600">₹{parseFloat(stats.total_amount_collected).toLocaleString()}</p>
              </div>
              <IndianRupee className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Payment</p>
                <p className="text-2xl font-bold">₹{parseFloat(stats.average_payment_amount).toLocaleString()}</p>
              </div>
              <Target className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Collection Rate</p>
                <p className="text-2xl font-bold text-green-600">{stats.collection_rate}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Status Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Payment Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span>On-time Payments</span>
                </div>
                <div className="text-right">
                  <div className="font-medium">{stats.on_time_payments}</div>
                  <div className="text-sm text-gray-500">
                    {((stats.on_time_payments / stats.total_repayments) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span>Late Payments</span>
                </div>
                <div className="text-right">
                  <div className="font-medium">{stats.late_payments}</div>
                  <div className="text-sm text-gray-500">
                    {((stats.late_payments / stats.total_repayments) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span>Failed Payments</span>
                </div>
                <div className="text-right">
                  <div className="font-medium">{stats.failed_payments}</div>
                  <div className="text-sm text-gray-500">
                    {((stats.failed_payments / stats.total_repayments) * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Methods</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.payment_method_breakdown.map((method) => (
                <div key={method.method} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${getPaymentMethodColor(method.method)}`}></div>
                      <span className="capitalize">{method.method.replace('_', ' ')}</span>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">₹{parseFloat(method.amount).toLocaleString()}</div>
                      <div className="text-sm text-gray-500">{method.count} payments</div>
                    </div>
                  </div>
                  <Progress value={method.percentage} className="h-2" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Monthly Collection Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.monthly_trend.map((month) => (
              <div key={month.month} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <div className="font-medium">{month.month}</div>
                  <div className="text-sm text-gray-500">{month.count} payments</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-green-600">₹{parseFloat(month.amount).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Top Collectors */}
      <Card>
        <CardHeader>
          <CardTitle>Top Collectors</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.top_collectors.map((collector, index) => (
              <div key={collector.collector_name} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge variant="outline">#{index + 1}</Badge>
                  <div>
                    <div className="font-medium">{collector.collector_name}</div>
                    <div className="text-sm text-gray-500">{collector.collection_count} collections</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-green-600">₹{parseFloat(collector.total_collected).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}