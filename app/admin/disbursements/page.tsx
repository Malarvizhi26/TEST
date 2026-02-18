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
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  CheckCircle,
  XCircle,
  CreditCard,
  Banknote,
  Clock,
  TrendingUp,
  Filter,
} from "lucide-react"
import { 
  getDisbursements, 
  createDisbursement, 
  updateDisbursement,
  Disbursement,
  DisbursementStatus 
} from "@/lib/api-client"

const statusColors: Record<DisbursementStatus, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  processing: "bg-blue-100 text-blue-800 border-blue-200",
  completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  failed: "bg-red-100 text-red-800 border-red-200",
}

const statusIcons: Record<DisbursementStatus, React.ElementType> = {
  pending: Clock,
  processing: TrendingUp,
  completed: CheckCircle,
  failed: XCircle,
}

export default function DisbursementTransactionsPage() {
  const [disbursements, setDisbursements] = useState<Disbursement[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isNewDisbursementOpen, setIsNewDisbursementOpen] = useState(false)
  const [selectedDisbursement, setSelectedDisbursement] = useState<Disbursement | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState("")
  
  // Form state for new disbursement
  const [newDisbursement, setNewDisbursement] = useState({
    loanId: "",
    amount: "",
    bankName: "",
    customerAccount: "",
    method: "bank",
    referenceNumber: "",
    remarks: ""
  })

  useEffect(() => {
    fetchDisbursements()
  }, [statusFilter])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchDisbursements()
    }, 500)
    return () => clearTimeout(delayedSearch)
  }, [searchQuery])

  const fetchDisbursements = async () => {
    setLoading(true)
    setError("")
    
    try {
      const result = await getDisbursements({
        status: statusFilter !== "all" ? statusFilter : undefined,
        limit: 100,
      })

      if (result.success && result.data) {
        let filteredData = result.data
        
        // Client-side search if query exists
        if (searchQuery.trim()) {
          filteredData = result.data.filter(disbursement => 
            disbursement.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            disbursement.transactionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
            disbursement.loanId.toLowerCase().includes(searchQuery.toLowerCase())
          )
        }
        
        setDisbursements(filteredData)
      } else {
        setError(result.error || "Failed to fetch disbursements")
      }
    } catch (err) {
      setError("Error loading disbursements")
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: string) => {
    try {
      const result = await updateDisbursement(id, { status: "processing" })
      if (result.success) {
        fetchDisbursements()
      } else {
        setError(result.error || "Failed to approve disbursement")
      }
    } catch (err) {
      setError("Error approving disbursement")
    }
  }

  const handleComplete = async (id: string) => {
    try {
      const result = await updateDisbursement(id, { status: "completed" })
      if (result.success) {
        fetchDisbursements()
      } else {
        setError(result.error || "Failed to complete disbursement")
      }
    } catch (err) {
      setError("Error completing disbursement")
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this disbursement?")) {
      try {
        setDisbursements((prev) => prev.filter((d) => d.id !== id))
      } catch (err) {
        setError("Error deleting disbursement")
      }
    }
  }

  const handleCreateDisbursement = async () => {
    setIsCreating(true)
    setCreateError("")
    
    // Validation
    if (!newDisbursement.loanId || !newDisbursement.amount) {
      setCreateError("Loan ID and Amount are required")
      setIsCreating(false)
      return
    }
    
    try {
      console.log('Creating disbursement with data:', newDisbursement)
      const result = await createDisbursement(newDisbursement)
      console.log('Create result:', result)
      
      if (result.success && result.data) {
        setDisbursements((prev) => [result.data, ...prev])
        setIsNewDisbursementOpen(false)
        resetForm()
      } else {
        setCreateError(result.error || "Failed to create disbursement")
      }
    } catch (error) {
      console.error('Create error:', error)
      setCreateError("Network error occurred")
    } finally {
      setIsCreating(false)
    }
  }

  const resetForm = () => {
    setNewDisbursement({
      loanId: "",
      amount: "",
      bankName: "",
      customerAccount: "",
      method: "bank",
      referenceNumber: "",
      remarks: ""
    })
    setCreateError("")
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const totalDisbursed = disbursements
    .filter((d) => d.status === "completed")
    .reduce((sum, d) => sum + d.amount, 0)
  const pendingAmount = disbursements
    .filter((d) => d.status === "pending" || d.status === "processing")
    .reduce((sum, d) => sum + d.amount, 0)
  const pendingCount = disbursements.filter((d) => d.status === "pending").length
  const processingCount = disbursements.filter((d) => d.status === "processing").length

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Disbursements</h2>
            <p className="text-sm text-muted-foreground">
              Manage fund disbursements and transaction tracking
            </p>
          </div>
          <Button onClick={() => setIsNewDisbursementOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Disbursement
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Banknote className="h-4 w-4" />
                Total Disbursed
              </CardDescription>
              <CardTitle className="text-2xl">{formatCurrency(totalDisbursed)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600" />
                Pending Amount
              </CardDescription>
              <CardTitle className="text-2xl text-amber-600">{formatCurrency(pendingAmount)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-amber-600" />
                Pending Approvals
              </CardDescription>
              <CardTitle className="text-3xl text-amber-600">{pendingCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                Processing
              </CardDescription>
              <CardTitle className="text-3xl text-blue-600">{processingCount}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle>Disbursement Transactions</CardTitle>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search transactions..."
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
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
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
                      <TableHead>Transaction ID</TableHead>
                      <TableHead>Loan ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Bank Details</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {disbursements.length > 0 ? (
                      disbursements.map((disbursement) => {
                        const StatusIcon = disbursement.status ? statusIcons[disbursement.status] : Clock
                        return (
                          <TableRow key={disbursement.id}>
                            <TableCell className="font-medium">{disbursement.transactionId}</TableCell>
                            <TableCell>{disbursement.loanId}</TableCell>
                            <TableCell>
                              <div className="font-medium">{disbursement.customerName}</div>
                            </TableCell>
                            <TableCell>
                              <div className="text-sm">
                                <div>{disbursement.bankName}</div>
                                <div className="text-muted-foreground">{disbursement.customerAccount}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {disbursement.method || 'Bank Transfer'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              {formatCurrency(disbursement.amount)}
                            </TableCell>
                            <TableCell>{new Date(disbursement.disbursementDate).toLocaleDateString("en-IN")}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`${statusColors[disbursement.status]} gap-1`}>
                                <StatusIcon className="h-3 w-3" />
                                {disbursement.status ? 
                                  disbursement.status.charAt(0).toUpperCase() + disbursement.status.slice(1) : 
                                  'Unknown'
                                }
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
                                    onClick={() => {
                                      setSelectedDisbursement(disbursement)
                                      setIsViewDialogOpen(true)
                                    }}
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  {disbursement.status === "pending" && (
                                    <DropdownMenuItem
                                      onClick={() => handleApprove(disbursement.id)}
                                      className="text-blue-600"
                                    >
                                      <TrendingUp className="mr-2 h-4 w-4" />
                                      Process
                                    </DropdownMenuItem>
                                  )}
                                  {disbursement.status === "processing" && (
                                    <DropdownMenuItem
                                      onClick={() => handleComplete(disbursement.id)}
                                      className="text-emerald-600"
                                    >
                                      <CheckCircle className="mr-2 h-4 w-4" />
                                      Mark Complete
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onClick={() => handleDelete(disbursement.id)}
                                    className="text-red-600"
                                  >
                                    <XCircle className="mr-2 h-4 w-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                          No disbursements found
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

      {/* View Disbursement Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Disbursement Details</DialogTitle>
            <DialogDescription>
              Transaction: {selectedDisbursement?.transactionId}
            </DialogDescription>
          </DialogHeader>
          {selectedDisbursement && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Loan ID</Label>
                  <p className="font-medium">{selectedDisbursement.loanId}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Amount</Label>
                  <p className="font-medium">{formatCurrency(selectedDisbursement.amount)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Customer</Label>
                  <p className="font-medium">{selectedDisbursement.customerName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Bank</Label>
                  <p className="font-medium">{selectedDisbursement.bankName}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Account</Label>
                  <p className="font-medium">{selectedDisbursement.customerAccount}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Date</Label>
                  <p className="font-medium">{selectedDisbursement.disbursementDate}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Method</Label>
                  <p className="font-medium">{selectedDisbursement.method || 'Bank Transfer'}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Reference</Label>
                  <p className="font-medium">{selectedDisbursement.referenceNumber || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-muted-foreground">Remarks</Label>
                  <p className="font-medium">{selectedDisbursement.remarks}</p>
                </div>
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

      {/* New Disbursement Dialog */}
      <Dialog open={isNewDisbursementOpen} onOpenChange={(open) => {
        setIsNewDisbursementOpen(open)
        if (!open) resetForm()
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>New Disbursement</DialogTitle>
            <DialogDescription>
              Create a new fund disbursement
            </DialogDescription>
          </DialogHeader>
          {createError && (
            <Alert variant="destructive">
              <AlertDescription>{createError}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="loanId">Loan ID</Label>
              <Input 
                id="loanId" 
                placeholder="Enter loan ID" 
                value={newDisbursement.loanId}
                onChange={(e) => setNewDisbursement(prev => ({...prev, loanId: e.target.value}))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input 
                id="amount" 
                type="number" 
                placeholder="Enter amount" 
                value={newDisbursement.amount}
                onChange={(e) => setNewDisbursement(prev => ({...prev, amount: e.target.value}))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bank">Bank Name</Label>
                <Input 
                  id="bank" 
                  placeholder="Bank name" 
                  value={newDisbursement.bankName}
                  onChange={(e) => setNewDisbursement(prev => ({...prev, bankName: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="account">Account Number</Label>
                <Input 
                  id="account" 
                  placeholder="Account number" 
                  value={newDisbursement.customerAccount}
                  onChange={(e) => setNewDisbursement(prev => ({...prev, customerAccount: e.target.value}))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="method">Disbursement Method</Label>
                <Select value={newDisbursement.method} onValueChange={(value) => setNewDisbursement(prev => ({...prev, method: value}))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank">Bank Transfer</SelectItem>
                    <SelectItem value="cash">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reference">Reference Number</Label>
                <Input 
                  id="reference" 
                  placeholder="Reference number" 
                  value={newDisbursement.referenceNumber}
                  onChange={(e) => setNewDisbursement(prev => ({...prev, referenceNumber: e.target.value}))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="remarks">Remarks</Label>
              <Input 
                id="remarks" 
                placeholder="Add remarks" 
                value={newDisbursement.remarks}
                onChange={(e) => setNewDisbursement(prev => ({...prev, remarks: e.target.value}))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsNewDisbursementOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button onClick={handleCreateDisbursement} disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Disbursement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
