"use client"

import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
const DropdownMenu = dynamic(() => import("@/components/ui/dropdown-menu").then(mod => ({ default: mod.DropdownMenu })), { ssr: false })
const DropdownMenuTrigger = dynamic(() => import("@/components/ui/dropdown-menu").then(mod => ({ default: mod.DropdownMenuTrigger })), { ssr: false })
const DropdownMenuContent = dynamic(() => import("@/components/ui/dropdown-menu").then(mod => ({ default: mod.DropdownMenuContent })), { ssr: false })
const DropdownMenuItem = dynamic(() => import("@/components/ui/dropdown-menu").then(mod => ({ default: mod.DropdownMenuItem })), { ssr: false })
const Select = dynamic(() => import("@/components/ui/select").then(mod => ({ default: mod.Select })), { ssr: false })
const SelectTrigger = dynamic(() => import("@/components/ui/select").then(mod => ({ default: mod.SelectTrigger })), { ssr: false })
const SelectContent = dynamic(() => import("@/components/ui/select").then(mod => ({ default: mod.SelectContent })), { ssr: false })
const SelectItem = dynamic(() => import("@/components/ui/select").then(mod => ({ default: mod.SelectItem })), { ssr: false })
const SelectValue = dynamic(() => import("@/components/ui/select").then(mod => ({ default: mod.SelectValue })), { ssr: false })
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  FileText,
  Filter,
  Calendar,
} from "lucide-react"
import { 
  getAllLoans, 
  getLoanDetails, 
  getLoanSchedulesByLoanId,
  LoanResponseFromAPI,
  LoanSchedule 
} from "@/lib/api-client"
import Link from "next/link"

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  active: "bg-emerald-100 text-emerald-800 border-emerald-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  overdue: "bg-red-100 text-red-800 border-red-200",
  closed: "bg-gray-100 text-gray-800 border-gray-200",
}

export default function LoanApplicationsPage() {
  const [loans, setLoans] = useState<LoanResponseFromAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedLoan, setSelectedLoan] = useState<LoanResponseFromAPI | null>(null)
  const [loanSchedules, setLoanSchedules] = useState<LoanSchedule[]>([])
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [schedulesLoading, setSchedulesLoading] = useState(false)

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

  const handleViewLoan = async (loan: LoanResponseFromAPI) => {
    setSelectedLoan(loan)
    setIsViewDialogOpen(true)
    await fetchLoanSchedules(loan.loan_id)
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

  const pendingCount = loans.filter((l) => l.loan_status === "pending").length
  const activeCount = loans.filter((l) => l.loan_status === "active").length
  const approvedCount = loans.filter((l) => l.loan_status === "approved").length
  const overdueCount = loans.filter((l) => l.loan_status === "overdue").length

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Loan Management</h2>
            <p className="text-sm text-muted-foreground">
              Manage and track all loan applications and schedules
            </p>
          </div>
          <Button asChild>
            <Link href="/admin/loan-application">
              <Plus className="mr-2 h-4 w-4" />
              New Loan
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Loans</CardDescription>
              <CardTitle className="text-3xl">{loans.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Pending</CardDescription>
              <CardTitle className="text-3xl text-amber-600">{pendingCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active</CardDescription>
              <CardTitle className="text-3xl text-emerald-600">{activeCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Overdue</CardDescription>
              <CardTitle className="text-3xl text-red-600">{overdueCount}</CardTitle>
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
                  <SelectTrigger className="w-full sm:w-40">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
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
                      <TableHead>Loan Type</TableHead>
                      <TableHead className="text-right">Principal Amount</TableHead>
                      <TableHead>Tenure</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loans.length > 0 ? (
                      loans.map((loan) => (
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
                          <TableCell>{loan.tenure} months</TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={statusColors[loan.loan_status] || statusColors.pending}
                            >
                              {loan.loan_status.charAt(0).toUpperCase() + loan.loan_status.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(loan.created_at)}</TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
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
                                  <Calendar className="mr-2 h-4 w-4" />
                                  Payment Schedule
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <FileText className="mr-2 h-4 w-4" />
                                  View Documents
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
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
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Loan Details</DialogTitle>
            <DialogDescription>
              Loan ID: {selectedLoan?.loan_id}
            </DialogDescription>
          </DialogHeader>
          {selectedLoan && (
            <div className="space-y-6">
              {/* Loan Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Customer Name</Label>
                  <p className="font-medium">{selectedLoan.customer.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p className="font-medium">{selectedLoan.customer.phone}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Loan Type</Label>
                  <p className="font-medium">{selectedLoan.loan_type.name}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Principal Amount</Label>
                  <p className="font-medium">{formatCurrency(selectedLoan.principal_amount)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Tenure</Label>
                  <p className="font-medium">{selectedLoan.tenure} months</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Interest Rate</Label>
                  <p className="font-medium">{selectedLoan.interest_percentage}% p.a.</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">EMI Amount</Label>
                  <p className="font-medium">{formatCurrency(selectedLoan.due_amount)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge
                    variant="outline"
                    className={statusColors[selectedLoan.loan_status] || statusColors.pending}
                  >
                    {selectedLoan.loan_status.charAt(0).toUpperCase() + selectedLoan.loan_status.slice(1)}
                  </Badge>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Purpose</Label>
                  <p className="font-medium">{selectedLoan.purpose}</p>
                </div>
              </div>

              {/* Payment Schedule */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Payment Schedule</h3>
                {schedulesLoading ? (
                  <div className="space-y-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : loanSchedules.length > 0 ? (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Installment</TableHead>
                          <TableHead>Due Date</TableHead>
                          <TableHead className="text-right">Due Amount</TableHead>
                          <TableHead className="text-right">Principal</TableHead>
                          <TableHead className="text-right">Interest</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {loanSchedules.slice(0, 5).map((schedule) => (
                          <TableRow key={schedule.id}>
                            <TableCell>{schedule.installment_number}</TableCell>
                            <TableCell>{formatDate(schedule.due_date)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(schedule.due_amount)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(schedule.principal_amount)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(schedule.interest_amount)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={
                                schedule.payment_status === "paid" ? "bg-green-100 text-green-800" :
                                schedule.payment_status === "overdue" ? "bg-red-100 text-red-800" :
                                "bg-amber-100 text-amber-800"
                              }>
                                {schedule.payment_status.charAt(0).toUpperCase() + schedule.payment_status.slice(1)}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {loanSchedules.length > 5 && (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        Showing first 5 installments of {loanSchedules.length} total
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-4">
                    No payment schedule available
                  </p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
