"use client"

import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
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
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  Download,
  FileText,
  TrendingUp,
  TrendingDown,
  IndianRupee,
  Users,
  Wallet,
  Calendar,
} from "lucide-react"
import {
  getMonthlyData,
  getLoanTypesData,
  getAgentPerformanceData,
  getNPAReportData,
  MonthlyData,
  LoanTypeData,
  AgentPerformanceData,
  NPAReportData,
} from "@/lib/api-client"

const COLORS = ["#0d9488", "#0891b2", "#6366f1", "#f59e0b", "#ef4444"]

export default function CollectionReportsPage() {
  const [dateRange, setDateRange] = useState("this_month")
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [loanTypeData, setLoanTypeData] = useState<LoanTypeData[]>([])
  const [agentPerformance, setAgentPerformance] = useState<AgentPerformanceData[]>([])
  const [npaReport, setNpaReport] = useState<NPAReportData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    fetchAllData()
  }, [dateRange])

  const fetchAllData = async () => {
    setLoading(true)
    setError("")
    
    try {
      const [monthlyResult, loanTypesResult, agentResult, npaResult] = await Promise.all([
        getMonthlyData(),
        getLoanTypesData(),
        getAgentPerformanceData(),
        getNPAReportData(),
      ])

      if (monthlyResult.success && monthlyResult.data) {
        setMonthlyData(monthlyResult.data)
      }
      if (loanTypesResult.success && loanTypesResult.data) {
        setLoanTypeData(loanTypesResult.data)
      }
      if (agentResult.success && agentResult.data) {
        setAgentPerformance(agentResult.data)
      }
      if (npaResult.success && npaResult.data) {
        setNpaReport(npaResult.data)
      }

      if (!monthlyResult.success || !loanTypesResult.success || !agentResult.success || !npaResult.success) {
        setError("Some data could not be loaded")
      }
    } catch (err) {
      setError("Error loading dashboard data")
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(1)}Cr`
    }
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`
    }
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const totalDisbursed = monthlyData.reduce((sum, d) => sum + d.disbursed, 0)
  const totalCollected = monthlyData.reduce((sum, d) => sum + d.collected, 0)
  const collectionRate = totalDisbursed > 0 ? Math.round((totalCollected / totalDisbursed) * 100) : 0

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Collection Reports</h2>
            <p className="text-sm text-muted-foreground">
              Analytics and insights for loan collections
            </p>
          </div>
          <div className="flex gap-2">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-40">
                <Calendar className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="this_week">This Week</SelectItem>
                <SelectItem value="this_month">This Month</SelectItem>
                <SelectItem value="this_quarter">This Quarter</SelectItem>
                <SelectItem value="this_year">This Year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                Total Disbursed
              </CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(totalDisbursed)}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-emerald-600">
                <TrendingUp className="h-4 w-4 mr-1" />
                +12.5% from last period
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4" />
                Total Collected
              </CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(totalCollected)}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-emerald-600">
                <TrendingUp className="h-4 w-4 mr-1" />
                +8.3% from last period
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Collection Rate</CardDescription>
              <CardTitle className="text-2xl">{collectionRate}%</CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={collectionRate} className="h-2" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                NPA Accounts
              </CardDescription>
              <CardTitle className="text-2xl text-red-600">3</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-red-600">
                <TrendingDown className="h-4 w-4 mr-1" />
                ₹4.5L at risk
              </div>
            </CardContent>
          </Card>
        </div>
        )}

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="agents">Agent Performance</TabsTrigger>
            <TabsTrigger value="loans">Loan Distribution</TabsTrigger>
            <TabsTrigger value="npa">NPA Report</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Collection Trends</CardTitle>
                <CardDescription>Monthly disbursement vs collection comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" stroke="#6b7280" fontSize={12} />
                      <YAxis stroke="#6b7280" fontSize={12} tickFormatter={(value) => `₹${value / 100000}L`} />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="disbursed"
                        stackId="1"
                        stroke="#0d9488"
                        fill="#0d9488"
                        fillOpacity={0.6}
                        name="Disbursed"
                      />
                      <Area
                        type="monotone"
                        dataKey="collected"
                        stackId="2"
                        stroke="#0891b2"
                        fill="#0891b2"
                        fillOpacity={0.6}
                        name="Collected"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="agents" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Agent Performance</CardTitle>
                <CardDescription>Collection performance by agent</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80 mb-6">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={agentPerformance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" stroke="#6b7280" fontSize={12} tickFormatter={(value) => `₹${value / 100000}L`} />
                      <YAxis type="category" dataKey="name" stroke="#6b7280" fontSize={12} width={100} />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
                      />
                      <Bar dataKey="target" fill="#e5e7eb" name="Target" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="achieved" fill="#0d9488" name="Achieved" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Agent</TableHead>
                        <TableHead className="text-right">Target</TableHead>
                        <TableHead className="text-right">Achieved</TableHead>
                        <TableHead>Progress</TableHead>
                        <TableHead className="text-right">Efficiency</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {agentPerformance.map((agent) => (
                        <TableRow key={agent.name}>
                          <TableCell className="font-medium">{agent.name}</TableCell>
                          <TableCell className="text-right">{formatCurrency(agent.target)}</TableCell>
                          <TableCell className="text-right">{formatCurrency(agent.achieved)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={agent.target > 0 ? (agent.achieved / agent.target) * 100 : 0} className="h-2 w-20" />
                              <span className="text-sm text-muted-foreground">
                                {agent.target > 0 ? Math.round((agent.achieved / agent.target) * 100) : 0}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={agent.efficiency >= 90 ? "text-emerald-600" : agent.efficiency >= 80 ? "text-amber-600" : "text-red-600"}>
                              {agent.efficiency}%
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="loans" className="space-y-6 mt-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Loan Type Distribution</CardTitle>
                  <CardDescription>Portfolio breakdown by loan type</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={loanTypeData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {loanTypeData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: number) => `${value}%`}
                          contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Loan Portfolio Details</CardTitle>
                  <CardDescription>Amount breakdown by loan type</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {loanTypeData.map((loan, index) => (
                      <div key={loan.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: COLORS[index] }}
                          />
                          <span className="text-sm font-medium">{loan.name}</span>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(loan.amount)}</div>
                          <div className="text-sm text-muted-foreground">{loan.value}%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="npa" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>NPA Report</CardTitle>
                    <CardDescription>Non-performing assets requiring attention</CardDescription>
                  </div>
                  <Button variant="outline" size="sm">
                    <FileText className="mr-2 h-4 w-4" />
                    Download Report
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Loan ID</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-right">Outstanding</TableHead>
                        <TableHead className="text-right">Days Overdue</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {npaReport.map((loan) => (
                        <TableRow key={loan.loanId}>
                          <TableCell className="font-medium">{loan.loanId}</TableCell>
                          <TableCell>{loan.customer}</TableCell>
                          <TableCell className="text-right font-medium text-red-600">
                            {formatCurrency(loan.outstanding)}
                          </TableCell>
                          <TableCell className="text-right">{loan.daysOverdue} days</TableCell>
                          <TableCell>
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              {loan.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
