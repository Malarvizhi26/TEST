"use client"

import React from "react"
import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Wallet,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Calendar,
  Filter,
  FileText,
  Download,
  IndianRupee,
  Users,
  TrendingUp,
  MapPin,
  Phone,
  Mail,
} from "lucide-react"
import { 
  getAllLoans, 
  getLoanSchedulesByLoanId,
  getLoanPaymentHistory,
  LoanResponseFromAPI,
  LoanSchedule,
  PaymentHistoryItem
} from "@/lib/api-client"
import { LoanApplicationForm } from "@/components/loan-application-form"
import Link from "next/link"

const statusColors: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800 border-emerald-200",
  closed: "bg-gray-100 text-gray-800 border-gray-200",
  defaulted: "bg-red-100 text-red-800 border-red-200",
  npa: "bg-amber-100 text-amber-800 border-amber-200",
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  overdue: "bg-red-100 text-red-800 border-red-200",
}

const statusIcons: Record<string, React.ElementType> = {
  active: CheckCircle2,
  closed: XCircle,
  defaulted: AlertTriangle,
  npa: Clock,
  pending: Clock,
  approved: CheckCircle2,
  rejected: XCircle,
  overdue: AlertTriangle,
}

export default function LoanManagementPage() {
  const [loans, setLoans] = useState<LoanResponseFromAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedLoan, setSelectedLoan] = useState<LoanResponseFromAPI | null>(null)
  const [loanSchedules, setLoanSchedules] = useState<LoanSchedule[]>([])
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([])
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isNewLoanDialogOpen, setIsNewLoanDialogOpen] = useState(false)
  const [schedulesLoading, setSchedulesLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)

  useEffect(() => {
    fetchLoans()
  }, [statusFilter])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchLoans()
    }, 500)

    return () => clearTimeout(delayedSearch)
  }, [searchQuery])

  const fetchLoans = async () => {
    setLoading(true)
    setError("")
    
    try {
      const result = await getAllLoans({
        loan_status: statusFilter !== "all" ? statusFilter : undefined,
        page_size: 100,
      })

      if (result.success && result.data) {
        // Handle paginated response - extract results array
        const loansArray = result.data.results || []
        let filteredData = loansArray
        
        // Client-side search if query exists
        if (searchQuery.trim()) {
          filteredData = loansArray.filter(loan => 
            loan.customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            loan.loan_id.toString().includes(searchQuery) ||
            loan.customer.phone.includes(searchQuery)
          )
        }
        
        setLoans(filteredData)
      } else {
        setError(result.error || "Failed to fetch loans")
      }
    } catch (err) {
      setError("Error loading loans")
    } finally {
      setLoading(false)
    }
  }

  const fetchLoanSchedules = async (loanId: number) => {
    setSchedulesLoading(true)
    try {
      const result = await getLoanSchedulesByLoanId(loanId)
      if (result.success && result.data) {
        setLoanSchedules(result.data)
      }
    } catch (err) {
      console.error("Error fetching loan schedules:", err)
    } finally {
      setSchedulesLoading(false)
    }
  }
  const fetchPaymentHistory = async (loanId: number) => {
    setHistoryLoading(true)
    try {
      const result = await getLoanPaymentHistory(loanId.toString())
      if (result.success && result.data) {
        setPaymentHistory(result.data)
      }
    } catch (err) {
      console.error("Error fetching payment history:", err)
    } finally {
      setHistoryLoading(false)
    }
  }
  const handleViewLoan = async (loan: LoanResponseFromAPI) => {
    setSelectedLoan(loan)
    setIsViewDialogOpen(true)
    await Promise.all([
      fetchLoanSchedules(loan.loan_id),
      fetchPaymentHistory(loan.loan_id)
    ])
  }

  const handleCloseDialog = () => {
    setIsViewDialogOpen(false)
    setLoanSchedules([])
    setPaymentHistory([])
    setSelectedLoan(null)
  }

  const formatCurrency = (amount: string | number) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(numAmount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN")
  }

  const totalPortfolio = loans.reduce((sum, l) => sum + parseFloat(l.principal_amount.toString()), 0)
  const activeLoans = loans.filter((l) => l.loan_status === "active").length
  const closedLoans = loans.filter((l) => l.loan_status === "closed").length
  const npaLoans = loans.filter((l) => l.loan_status === "overdue" || l.loan_status === "npa").length

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Loan Management</h2>
            <p className="text-sm text-muted-foreground">
              Manage loan details, schedules, and status
            </p>
          </div>
          <Button onClick={() => setIsNewLoanDialogOpen(true)}>
            <FileText className="mr-2 h-4 w-4" />
            New Loan
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                Total Portfolio
              </CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(totalPortfolio)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Active Loans
              </CardDescription>
              <CardTitle className="text-3xl text-emerald-600">{activeLoans}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-gray-600" />
                Closed Loans
              </CardDescription>
              <CardTitle className="text-3xl text-gray-600">{closedLoans}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Overdue / NPA
              </CardDescription>
              <CardTitle className="text-3xl text-red-600">{npaLoans}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle>All Loans</CardTitle>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search loans..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-full sm:w-64"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-40" suppressHydrationWarning>
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Loan ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Principal</TableHead>
                      <TableHead className="text-right">EMI</TableHead>
                      <TableHead>Tenure</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loans.length > 0 ? (
                      loans.map((loan) => {
                        const StatusIcon = statusIcons[loan.loan_status] || Clock
                        return (
                          <TableRow key={loan.loan_id}>
                            <TableCell className="font-medium">{loan.loan_id}</TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{loan.customer.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {loan.customer.phone}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{loan.loan_type.name}</TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(loan.principal_amount)}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatCurrency(loan.due_amount)}
                            </TableCell>
                            <TableCell>{loan.tenure} months</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`${statusColors[loan.loan_status] || statusColors.pending} gap-1`}>
                                <StatusIcon className="h-3 w-3" />
                                {loan.loan_status.toUpperCase()}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild suppressHydrationWarning>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                    <span className="sr-only">Actions</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => handleViewLoan(loan)}
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Loan
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <Calendar className="mr-2 h-4 w-4" />
                                    View Schedule
                                  </DropdownMenuItem>
                                  <DropdownMenuItem>
                                    <FileText className="mr-2 h-4 w-4" />
                                    Generate Statement
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          No loans found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* View Loan Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={(open) => !open && handleCloseDialog()}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-4 border-b">
            <div className="flex items-start justify-between">
              <div>
                <DialogTitle className="text-2xl flex items-center gap-2">
                  <Wallet className="h-6 w-6 text-blue-600" />
                  Loan Details
                </DialogTitle>
                <DialogDescription className="mt-1">
                  Application No: <span className="font-mono font-semibold">LN-{selectedLoan?.loan_id}</span>
                </DialogDescription>
              </div>
              {selectedLoan && (
                <Badge 
                  variant="outline" 
                  className={`${statusColors[selectedLoan.loan_status] || statusColors.pending} text-sm px-3 py-1`}
                >
                  {selectedLoan.loan_status.toUpperCase()}
                </Badge>
              )}
            </div>
          </DialogHeader>
          {selectedLoan && (
            <Tabs defaultValue="details" className="mt-4">
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="details" className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Details
                </TabsTrigger>
                <TabsTrigger value="schedule" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Schedule
                </TabsTrigger>
                <TabsTrigger value="history" className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  History
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="details" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {/* Left Column */}
                  <div className="space-y-4">
                    {/* Customer Info */}
                    <Card className="border-blue-100">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-blue-100 flex items-center justify-center">
                            <Users className="h-3.5 w-3.5 text-blue-600" />
                          </div>
                          <CardTitle className="text-sm font-semibold">Customer Details</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center gap-2 pb-2 border-b">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground">Full Name</p>
                            <p className="font-semibold text-sm">{selectedLoan.customer.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                          <div className="flex-1">
                            <p className="text-xs text-muted-foreground">Phone</p>
                            <p className="font-mono text-sm font-medium">{selectedLoan.customer.phone}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Financial Summary */}
                    <Card className="border-emerald-100">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-emerald-100 flex items-center justify-center">
                            <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                          </div>
                          <CardTitle className="text-sm font-semibold">Financial Overview</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b">
                          <span className="text-xs text-muted-foreground">Principal Amount</span>
                          <span className="font-bold text-emerald-700">{formatCurrency(selectedLoan.principal_amount)}</span>
                        </div>
                        <div className="flex items-center justify-between pb-2 border-b">
                          <span className="text-xs text-muted-foreground">Interest Rate</span>
                          <span className="font-bold text-amber-700">{selectedLoan.interest_percentage}% p.a.</span>
                        </div>
                        <div className="flex items-center justify-between pb-2 border-b">
                          <span className="text-xs text-muted-foreground">Tenure</span>
                          <span className="font-bold text-purple-700">{selectedLoan.tenure} months</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Monthly EMI</span>
                          <span className="font-bold text-lg text-emerald-600">{formatCurrency(selectedLoan.due_amount)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    {/* Loan Details */}
                    <Card className="border-purple-100">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-purple-100 flex items-center justify-center">
                            <FileText className="h-3.5 w-3.5 text-purple-600" />
                          </div>
                          <CardTitle className="text-sm font-semibold">Loan Information</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-start justify-between pb-2 border-b">
                          <div>
                            <p className="text-xs text-muted-foreground">Loan Type</p>
                            <p className="font-semibold text-sm">{selectedLoan.loan_type.name}</p>
                          </div>
                          <Badge variant="secondary" className="text-xs">
                            {selectedLoan.repayment_mode || 'Monthly'}
                          </Badge>
                        </div>
                        <div className="pb-2 border-b">
                          <p className="text-xs text-muted-foreground">Purpose</p>
                          <p className="font-medium text-sm">{selectedLoan.purpose || 'Not specified'}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          <div>
                            <p className="text-xs text-muted-foreground">Application Date</p>
                            <p className="font-medium text-sm">{formatDate(selectedLoan.created_at)}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Repayment Progress */}
                    <Card className="border-amber-100">
                      <CardHeader className="pb-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-amber-100 flex items-center justify-center">
                            <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
                          </div>
                          <CardTitle className="text-sm font-semibold">Repayment Progress</CardTitle>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 mb-3">
                          <div className="text-center p-2 bg-emerald-50 rounded-lg">
                            <p className="text-xl font-bold text-emerald-700">
                              {loanSchedules.filter(s => s.payment_status === 'paid').length}
                            </p>
                            <p className="text-xs text-muted-foreground">Paid</p>
                          </div>
                          <div className="text-center p-2 bg-amber-50 rounded-lg">
                            <p className="text-xl font-bold text-amber-700">
                              {loanSchedules.filter(s => s.payment_status === 'pending').length}
                            </p>
                            <p className="text-xs text-muted-foreground">Pending</p>
                          </div>
                          <div className="text-center p-2 bg-red-50 rounded-lg">
                            <p className="text-xl font-bold text-red-700">
                              {loanSchedules.filter(s => s.payment_status === 'overdue').length}
                            </p>
                            <p className="text-xs text-muted-foreground">Overdue</p>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Overall Progress</span>
                            <span className="font-bold text-base">
                              {loanSchedules.length > 0 
                                ? Math.round((loanSchedules.filter(s => s.payment_status === 'paid').length / loanSchedules.length) * 100)
                                : 0}%
                            </span>
                          </div>
                          <Progress 
                            value={loanSchedules.length > 0 
                              ? (loanSchedules.filter(s => s.payment_status === 'paid').length / loanSchedules.length) * 100
                              : 0
                            } 
                            className="h-3"
                          />
                          <p className="text-xs text-center text-muted-foreground">
                            {loanSchedules.filter(s => s.payment_status === 'paid').length} of {loanSchedules.length} EMIs completed
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="schedule" className="space-y-4">
                {schedulesLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : loanSchedules.length > 0 ? (
                  <>
                    {/* Schedule Summary */}
                    <div className="grid grid-cols-4 gap-3 mb-4">
                      <Card className="border-blue-100 bg-blue-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <FileText className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Total EMIs</p>
                              <p className="text-lg font-bold text-blue-700">{loanSchedules.length}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-emerald-100 bg-emerald-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Paid</p>
                              <p className="text-lg font-bold text-emerald-700">
                                {loanSchedules.filter(s => s.payment_status === 'paid').length}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-amber-100 bg-amber-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                              <Clock className="h-4 w-4 text-amber-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Pending</p>
                              <p className="text-lg font-bold text-amber-700">
                                {loanSchedules.filter(s => s.payment_status === 'pending').length}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-red-100 bg-red-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Overdue</p>
                              <p className="text-lg font-bold text-red-700">
                                {loanSchedules.filter(s => s.payment_status === 'overdue').length}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Schedule Table */}
                    <Card>
                      <CardContent className="p-0">
                        <div className="rounded-md overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/50">
                                <TableHead className="font-semibold">EMI No.</TableHead>
                                <TableHead className="font-semibold">Due Date</TableHead>
                                <TableHead className="font-semibold">Principal</TableHead>
                                <TableHead className="font-semibold">Interest</TableHead>
                                <TableHead className="font-semibold text-right">Total Due</TableHead>
                                <TableHead className="font-semibold">Status</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {loanSchedules.map((schedule) => (
                                <TableRow 
                                  key={schedule.id}
                                  className={
                                    schedule.payment_status === 'paid' ? 'bg-emerald-50/30' :
                                    schedule.payment_status === 'overdue' ? 'bg-red-50/30' :
                                    ''
                                  }
                                >
                                  <TableCell className="font-medium">
                                    <div className="flex items-center gap-2">
                                      <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold">
                                        {schedule.installment_number}
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1 text-sm">
                                      <Calendar className="h-3 w-3 text-muted-foreground" />
                                      {formatDate(schedule.due_date)}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-sm">
                                    {schedule.principal_amount ? formatCurrency(schedule.principal_amount) : "—"}
                                  </TableCell>
                                  <TableCell className="text-sm">
                                    {schedule.interest_amount ? formatCurrency(schedule.interest_amount) : "—"}
                                  </TableCell>
                                  <TableCell className="text-right font-semibold">
                                    {schedule.due_amount ? formatCurrency(schedule.due_amount) : "N/A"}
                                  </TableCell>
                                  <TableCell>
                                    <Badge 
                                      variant="outline" 
                                      className={
                                        schedule.payment_status === "paid" 
                                          ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                                        schedule.payment_status === "overdue" 
                                          ? "bg-red-100 text-red-800 border-red-200" :
                                          "bg-amber-100 text-amber-800 border-amber-200"
                                      }
                                    >
                                      {schedule.payment_status 
                                        ? schedule.payment_status.charAt(0).toUpperCase() + schedule.payment_status.slice(1) 
                                        : "Pending"}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center space-y-2">
                        <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                          <Calendar className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm text-muted-foreground">No payment schedule available</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
              
              <TabsContent value="history" className="space-y-4">
                {historyLoading ? (
                  <div className="space-y-3">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : paymentHistory.length > 0 ? (
                  <>
                    {/* Payment Summary */}
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <Card className="border-emerald-100 bg-emerald-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                              <IndianRupee className="h-4 w-4 text-emerald-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Total Paid</p>
                              <p className="text-lg font-bold text-emerald-700">
                                {formatCurrency(
                                  paymentHistory.reduce((sum, p) => sum + parseFloat(p.amount_paid), 0)
                                )}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-blue-100 bg-blue-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <CheckCircle2 className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Transactions</p>
                              <p className="text-lg font-bold text-blue-700">{paymentHistory.length}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="border-purple-100 bg-purple-50/30">
                        <CardContent className="pt-4 pb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-purple-100 flex items-center justify-center">
                              <Calendar className="h-4 w-4 text-purple-600" />
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Last Payment</p>
                              <p className="text-sm font-bold text-purple-700">
                                {paymentHistory.length > 0 
                                  ? new Date(paymentHistory[0].payment_date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })
                                  : '—'}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Payment History Table */}
                    <Card>
                      <CardContent className="p-0">
                        <div className="rounded-md overflow-hidden">
                          <Table>
                            <TableHeader>
                              <TableRow className="bg-muted/50">
                                <TableHead className="font-semibold">Date</TableHead>
                                <TableHead className="font-semibold">Amount</TableHead>
                                <TableHead className="font-semibold">Method</TableHead>
                                <TableHead className="font-semibold">Transaction ID</TableHead>
                                <TableHead className="font-semibold">Status</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {paymentHistory.map((payment, index) => (
                                <TableRow 
                                  key={payment.id}
                                  className={index % 2 === 0 ? 'bg-muted/20' : ''}
                                >
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                                        <Calendar className="h-3 w-3 text-blue-600" />
                                      </div>
                                      <div>
                                        <p className="font-medium text-sm">{formatDate(payment.payment_date)}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {new Date(payment.payment_date).toLocaleDateString('en-IN', { weekday: 'short' })}
                                        </p>
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-1">
                                      <IndianRupee className="h-3 w-3 text-emerald-600" />
                                      <span className="font-semibold text-emerald-700">
                                        {formatCurrency(payment.amount_paid)}
                                      </span>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="secondary" className="capitalize text-xs">
                                      {payment.payment_method.replace('_', ' ')}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                      {payment.transaction_id}
                                    </code>
                                  </TableCell>
                                  <TableCell>
                                    <Badge 
                                      variant="outline" 
                                      className="bg-emerald-100 text-emerald-800 border-emerald-200"
                                    >
                                      <CheckCircle2 className="h-3 w-3 mr-1" />
                                      {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                ) : (
                  <Card>
                    <CardContent className="py-12">
                      <div className="text-center space-y-2">
                        <div className="mx-auto h-12 w-12 rounded-full bg-muted flex items-center justify-center">
                          <Clock className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm text-muted-foreground">No payment history available</p>
                        <p className="text-xs text-muted-foreground">Payments will appear here once recorded</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter className="sm:justify-between border-t pt-4 mt-6">
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Download Statement
              </Button>
              <Button variant="outline" size="sm">
                <FileText className="h-4 w-4 mr-2" />
                Print
              </Button>
            </div>
            <Button variant="default" onClick={handleCloseDialog}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Loan Dialog */}
      <Dialog open={isNewLoanDialogOpen} onOpenChange={setIsNewLoanDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Create New Loan</DialogTitle>
            <DialogDescription>
              Fill in the details below to create a new loan
            </DialogDescription>
          </DialogHeader>
          <LoanApplicationForm onSuccess={() => {
            setIsNewLoanDialogOpen(false)
            fetchLoans()
          }} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
