"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Search, Eye, IndianRupee, Phone, MapPin, Calendar, User, Wallet } from "lucide-react"
import Link from "next/link"
import { getEMICollections } from "@/lib/api-client"

interface LoanData {
  loan_id: number
  customerName: string
  phone: string
  address: string
  loanAmount: number
  schedules: any[]
}

export default function AssignedLoansPage() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedLoan, setSelectedLoan] = useState<any>(null)
  const [loans, setLoans] = useState<LoanData[]>([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    loadAssignedLoans()
  }, [])

  const loadAssignedLoans = async () => {
    try {
      const response = await getEMICollections()
      if (!response.success || !response.data) {
        console.error('Failed to load collections:', response.error)
        setLoans([])
        return
      }
      const collections = response.data
      console.log('Collections data:', collections.slice(0, 2)) // Debug: check structure
      
      const groupedByLoan = collections.reduce((acc: any, schedule: any) => {
        // Extract loan_id from loanId field (e.g., "L15" -> 15)
        const loanIdStr = schedule.loanId || schedule.loan_id
        const loanId = typeof loanIdStr === 'string' ? parseInt(loanIdStr.replace('L', '')) : loanIdStr
        
        if (!acc[loanId]) {
          acc[loanId] = {
            loan_id: loanId,
            customerName: schedule.customerName || 'Unknown',
            phone: schedule.customerPhone || 'N/A',
            address: schedule.customerAddress || 'N/A',
            loanAmount: schedule.loanAmount || 0,
            schedules: []
          }
        }
        acc[loanId].schedules.push(schedule)
        return acc
      }, {})
      setLoans(Object.values(groupedByLoan))
    } catch (error) {
      console.error('Failed to load loans:', error)
    } finally {
      setLoading(false)
    }
  }

  const getLoanStats = (loan: LoanData) => {
    const totalEMIs = loan.schedules.length
    const paidEMIs = loan.schedules.filter(s => s.status === 'paid').length
    const pendingEMIs = totalEMIs - paidEMIs
    const overdueSchedules = loan.schedules.filter(s => s.status === 'overdue')
    const overdueAmount = overdueSchedules.reduce((sum, s) => sum + (s.emiAmount || s.total_due || 0), 0)
    const nextDue = loan.schedules.find(s => s.status !== 'paid')
    const hasOverdue = overdueSchedules.length > 0
    
    return {
      totalEMIs,
      paidEMIs,
      pendingEMIs,
      overdueAmount,
      nextDueDate: nextDue?.dueDate || nextDue?.due_date || null,
      emiAmount: loan.schedules[0]?.emiAmount || loan.schedules[0]?.total_due || 0,
      status: hasOverdue ? 'overdue' : 'active'
    }
  }

  const filteredLoans = loans.filter((loan) => {
    const matchesSearch = 
      (loan.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
      `L${loan.loan_id}`.toLowerCase().includes(search.toLowerCase()) ||
      (loan.phone || '').includes(search)
    const stats = getLoanStats(loan)
    const matchesStatus = statusFilter === "all" || stats.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const totalAssigned = loans.length
  const overdueLoans = loans.filter(l => getLoanStats(l).status === "overdue").length
  const totalOverdueAmount = loans.reduce((sum, l) => sum + getLoanStats(l).overdueAmount, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Assigned Loans</h1>
        <p className="text-muted-foreground mt-1">View and manage your assigned loan schedules</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Assigned</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{totalAssigned}</div>
            <p className="text-xs text-muted-foreground">Active loan accounts</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue Loans</CardTitle>
            <Calendar className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{overdueLoans}</div>
            <p className="text-xs text-muted-foreground">Require immediate attention</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Overdue</CardTitle>
            <IndianRupee className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">₹{totalOverdueAmount.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Pending collection</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Loan Schedules</CardTitle>
          <CardDescription>All loans assigned to you for collection</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, loan ID, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>EMI Amount</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Next Due</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow key="loading">
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Loading assigned loans...
                    </TableCell>
                  </TableRow>
                ) : filteredLoans.length === 0 ? (
                  <TableRow key="no-data">
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No loans found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLoans.map((loan) => {
                    const stats = getLoanStats(loan)
                    return (
                      <TableRow key={loan.loan_id}>
                        <TableCell className="font-medium">L{loan.loan_id}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{loan.customerName}</div>
                            <div className="text-sm text-muted-foreground">{loan.phone}</div>
                          </div>
                        </TableCell>
                        <TableCell>₹{stats.emiAmount.toLocaleString()}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-secondary rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-accent rounded-full"
                                style={{ width: `${(stats.paidEMIs / stats.totalEMIs) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {stats.paidEMIs}/{stats.totalEMIs}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>{mounted && stats.nextDueDate ? new Date(stats.nextDueDate).toLocaleDateString() : 'N/A'}</TableCell>
                        <TableCell>
                          <Badge variant={stats.status === "overdue" ? "destructive" : "default"}>
                            {stats.status === "overdue" ? "Overdue" : "Active"}
                          </Badge>
                          {stats.overdueAmount > 0 && (
                            <div className="text-xs text-destructive mt-1">
                              ₹{stats.overdueAmount.toLocaleString()} due
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="icon"
                                  onClick={() => setSelectedLoan(loan)}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-lg">
                                <DialogHeader>
                                  <DialogTitle>Loan Details - L{loan.loan_id}</DialogTitle>
                                  <DialogDescription>Complete loan information</DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                  <div className="flex items-start gap-3">
                                    <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                      <p className="font-medium">{loan.customerName}</p>
                                      <p className="text-sm text-muted-foreground">Customer</p>
                                    </div>
                                  </div>
                                  <div className="flex items-start gap-3">
                                    <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                      <p className="font-medium">{loan.phone}</p>
                                      <p className="text-sm text-muted-foreground">Phone</p>
                                    </div>
                                  </div>
                                  <div className="flex items-start gap-3">
                                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                                    <div>
                                      <p className="font-medium">{loan.address}</p>
                                      <p className="text-sm text-muted-foreground">Address</p>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                                    <div>
                                      <p className="text-sm text-muted-foreground">Loan Amount</p>
                                      <p className="font-semibold">₹{loan.loanAmount.toLocaleString()}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">EMI Amount</p>
                                      <p className="font-semibold">₹{stats.emiAmount.toLocaleString()}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Pending EMIs</p>
                                      <p className="font-semibold">{stats.pendingEMIs} of {stats.totalEMIs}</p>
                                    </div>
                                    <div>
                                      <p className="text-sm text-muted-foreground">Next Due Date</p>
                                      <p className="font-semibold">{mounted && stats.nextDueDate ? new Date(stats.nextDueDate).toLocaleDateString() : 'N/A'}</p>
                                    </div>
                                    {stats.overdueAmount > 0 && (
                                      <div className="col-span-2">
                                        <p className="text-sm text-muted-foreground">Overdue Amount</p>
                                        <p className="font-semibold text-destructive">₹{stats.overdueAmount.toLocaleString()}</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex gap-3">
                                  <Button asChild className="flex-1">
                                    <Link href={`/agent/collect?loan=${loan.loan_id}`}>
                                      <IndianRupee className="h-4 w-4 mr-2" />
                                      Collect Payment
                                    </Link>
                                  </Button>
                                  <Button variant="outline" asChild>
                                    <a href={`tel:${loan.phone.replace(/\s/g, '')}`}>
                                      <Phone className="h-4 w-4 mr-2" />
                                      Call
                                    </a>
                                  </Button>
                                </div>
                              </DialogContent>
                            </Dialog>
                            <Button size="sm" asChild>
                              <Link href={`/agent/collect?loan=${loan.loan_id}`}>
                                Collect
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
