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
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Calendar,
  Filter,
  UserPlus,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  User,
} from "lucide-react"
import { getEMICollections, collectEMIPayment, getAgentsForCollections, assignAgentToCollection, bulkAssignAgentToCollections } from "@/lib/api-client"

type PaymentStatus = "paid" | "pending" | "overdue" | "partial"

interface EMICollection {
  id: string
  loanId: string
  customerName: string
  customerPhone: string
  emiNumber: number
  totalEmis: number
  emiAmount: number
  dueDate: string
  paidDate: string | null
  paidAmount: number
  status: PaymentStatus
  agentName: string
  paymentMode: string | null
}

const statusColors: Record<PaymentStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  overdue: "bg-red-50 text-red-700 border-red-200",
  partial: "bg-blue-50 text-blue-700 border-blue-200",
}

const statusIcons: Record<PaymentStatus, React.ElementType> = {
  paid: CheckCircle2,
  pending: Clock,
  overdue: AlertTriangle,
  partial: TrendingUp,
}

export default function RepaymentsCollectionsPage() {
  const [collections, setCollections] = useState<EMICollection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedCollection, setSelectedCollection] = useState<EMICollection | null>(null)
  const [selectedCollections, setSelectedCollections] = useState<string[]>([])
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false)
  const [isAssignAgentOpen, setIsAssignAgentOpen] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMode, setPaymentMode] = useState("")
  const [paymentNotes, setPaymentNotes] = useState("")
  const [agents, setAgents] = useState<{id: string, name: string}[]>([])
  const [selectedAgent, setSelectedAgent] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [expandedCustomers, setExpandedCustomers] = useState<Set<string>>(new Set())

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    fetchCollections()
    fetchAgents()
  }, [statusFilter])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchCollections()
    }, 500)
    return () => clearTimeout(delayedSearch)
  }, [searchQuery])

  const fetchCollections = async () => {
    setLoading(true)
    setError("")
    
    try {
      const result = await getEMICollections({
        status: statusFilter !== "all" ? statusFilter : undefined,
        limit: 100,
      })

      if (result.success && result.data) {
        let filteredData = result.data
        
        // Client-side search if query exists
        if (searchQuery.trim()) {
          filteredData = result.data.filter((collection: EMICollection) => 
            collection.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            collection.loanId.toLowerCase().includes(searchQuery.toLowerCase())
          )
        }
        
        setCollections(filteredData)
      } else {
        setError(result.error || "Failed to fetch collections")
      }
    } catch (err) {
      setError("Error loading collections")
    } finally {
      setLoading(false)
    }
  }

  const fetchAgents = async () => {
    try {
      const result = await getAgentsForCollections()
      if (result.success && result.data) {
        setAgents(result.data)
      }
    } catch (err) {
      console.error("Error fetching agents:", err)
    }
  }

  const handleRecordPayment = async () => {
    if (selectedCollection && paymentAmount && paymentMode) {
      setIsSubmitting(true)
      setError("")
      
      console.log('Recording payment:', {
        collectionId: selectedCollection.id,
        amount: parseFloat(paymentAmount),
        mode: paymentMode
      })
      
      try {
        const result = await collectEMIPayment(
          selectedCollection.id,
          parseFloat(paymentAmount),
          paymentMode
        )

        console.log('Payment result:', result)

        if (result.success) {
          setIsRecordPaymentOpen(false)
          setPaymentAmount("")
          setPaymentMode("")
          setPaymentNotes("")
          setSelectedCollection(null)
          await fetchCollections() // Refresh data
        } else {
          setError(result.error || "Failed to record payment")
          console.error('Payment error:', result.error)
        }
      } catch (err) {
        console.error('Payment exception:', err)
        setError("Error recording payment")
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const handleAssignAgent = async () => {
    if (selectedAgent) {
      setIsSubmitting(true)
      try {
        let result
        if (selectedCollections.length > 1) {
          result = await bulkAssignAgentToCollections(selectedCollections, selectedAgent)
        } else {
          result = await assignAgentToCollection(selectedCollections[0], selectedAgent)
        }

        if (result.success) {
          setIsAssignAgentOpen(false)
          setSelectedAgent("")
          setSelectedCollections([])
          fetchCollections() // Refresh data
        } else {
          setError(result.error || "Failed to assign agent")
        }
      } catch (err) {
        setError("Error assigning agent")
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const handleSelectCollection = (collectionId: string) => {
    setSelectedCollections(prev => 
      prev.includes(collectionId) 
        ? prev.filter(id => id !== collectionId)
        : [...prev, collectionId]
    )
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
    if (!mounted) return ''
    return new Date(dateString).toLocaleDateString("en-IN")
  }

  const totalDue = collections.reduce((sum, c) => sum + c.emiAmount, 0)
  const totalCollected = collections.reduce((sum, c) => sum + c.paidAmount, 0)
  const overdueCount = collections.filter((c) => c.status === "overdue").length
  const collectionRate = totalDue > 0 ? Math.round((totalCollected / totalDue) * 100) : 0

  // Group collections by customer
  const groupedByCustomer = collections.reduce((acc, collection) => {
    const key = `${collection.customerName}-${collection.loanId}`
    if (!acc[key]) {
      acc[key] = {
        customerName: collection.customerName,
        customerPhone: collection.customerPhone,
        loanId: collection.loanId,
        collections: [],
        totalDue: 0,
        totalPaid: 0,
        overdueCount: 0,
      }
    }
    acc[key].collections.push(collection)
    acc[key].totalDue += collection.emiAmount
    acc[key].totalPaid += collection.paidAmount
    if (collection.status === 'overdue') acc[key].overdueCount++
    return acc
  }, {} as Record<string, any>)

  const customerGroups = Object.values(groupedByCustomer)

  const toggleCustomer = (key: string) => {
    setExpandedCustomers(prev => {
      const newSet = new Set(prev)
      if (newSet.has(key)) {
        newSet.delete(key)
      } else {
        newSet.add(key)
      }
      return newSet
    })
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <DashboardHeader />

      <main className="flex-1 p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Repayments & Collections</h1>
            <p className="text-gray-600 mt-1">
              Track EMI payments and manage collections efficiently
            </p>
          </div>
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={fetchCollections}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            {selectedCollections.length > 0 && (
              <Button 
                variant="outline" 
                onClick={() => setIsAssignAgentOpen(true)}
                className="gap-2"
              >
                <UserPlus className="h-4 w-4" />
                Assign Agent ({selectedCollections.length})
              </Button>
            )}
            <Button 
              onClick={() => setIsRecordPaymentOpen(true)}
              className="gap-2 bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-6 md:grid-cols-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardDescription className="flex items-center gap-2 text-gray-600">
                <IndianRupee className="h-4 w-4" />
                Total Due
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-gray-900">{formatCurrency(totalDue)}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardDescription className="flex items-center gap-2 text-gray-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Collected
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-emerald-600">{formatCurrency(totalCollected)}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardDescription className="flex items-center gap-2 text-gray-600">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                Overdue EMIs
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-red-600">{overdueCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <CardDescription className="text-gray-600">Collection Rate</CardDescription>
              <CardTitle className="text-2xl font-bold text-gray-900">{collectionRate}%</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <Progress value={collectionRate} className="h-2" />
            </CardContent>
          </Card>
        </div>

        {/* Main Table */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="border-b border-gray-100">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle className="text-xl font-semibold text-gray-900">EMI Collections</CardTitle>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Search by customer or loan ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-full sm:w-64 border-gray-200 focus:border-blue-500"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-40 border-gray-200" suppressHydrationWarning>
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent suppressHydrationWarning>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {error && (
              <Alert variant="destructive" className="m-6 mb-0">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {loading ? (
              <div className="p-6 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow className="border-gray-200">
                      <TableHead className="w-12 pl-6"></TableHead>
                      <TableHead className="font-semibold text-gray-700">Customer / Loan</TableHead>
                      <TableHead className="text-right font-semibold text-gray-700">Total Due</TableHead>
                      <TableHead className="text-right font-semibold text-gray-700">Collected</TableHead>
                      <TableHead className="text-center font-semibold text-gray-700">EMIs</TableHead>
                      <TableHead className="text-center font-semibold text-gray-700">Overdue</TableHead>
                      <TableHead className="text-right font-semibold text-gray-700 pr-6">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerGroups.length > 0 ? (
                      customerGroups.map((group) => {
                        const key = `${group.customerName}-${group.loanId}`
                        const isExpanded = expandedCustomers.has(key)
                        return (
                          <React.Fragment key={key}>
                            {/* Customer Row */}
                            <TableRow 
                              className="border-gray-100 hover:bg-gray-50 cursor-pointer" 
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleCustomer(key)
                              }}
                            >
                              <TableCell className="pl-6">
                                {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <div className="p-2 bg-blue-50 rounded-full">
                                    <User className="h-4 w-4 text-blue-600" />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-gray-900">{group.customerName}</div>
                                    <div className="text-sm text-gray-500">Loan: {group.loanId} • {group.customerPhone}</div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-right font-medium">{formatCurrency(group.totalDue)}</TableCell>
                              <TableCell className="text-right font-medium text-emerald-600">{formatCurrency(group.totalPaid)}</TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                  {group.collections.length} EMIs
                                </Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                {group.overdueCount > 0 ? (
                                  <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                    {group.overdueCount}
                                  </Badge>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right pr-6">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setSelectedCollections(group.collections.map((c: EMICollection) => c.id))
                                    setIsAssignAgentOpen(true)
                                  }}
                                  className="border-gray-200 text-gray-700 hover:bg-gray-50"
                                >
                                  <UserPlus className="h-3 w-3 mr-1" />
                                  Assign
                                </Button>
                              </TableCell>
                            </TableRow>
                            
                            {/* Expanded EMI Rows */}
                            {isExpanded && group.collections.map((collection: EMICollection) => {
                              const StatusIcon = statusIcons[collection.status]
                              return (
                                <TableRow key={collection.id} className="border-gray-100 bg-gray-50/50">
                                  <TableCell className="pl-12">
                                    <input
                                      type="checkbox"
                                      checked={selectedCollections.includes(collection.id)}
                                      onChange={() => handleSelectCollection(collection.id)}
                                      className="rounded border-gray-300"
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <div className="text-sm">
                                      <span className="font-medium text-gray-900">EMI {collection.emiNumber}</span>
                                      <span className="text-gray-500"> / {collection.totalEmis}</span>
                                      <span className="text-gray-400 mx-2">•</span>
                                      <span className="text-gray-600">Due: {formatDate(collection.dueDate)}</span>
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-right font-medium">{formatCurrency(collection.emiAmount)}</TableCell>
                                  <TableCell className="text-right">
                                    {collection.paidAmount > 0 ? (
                                      <span className="text-emerald-600 font-medium">{formatCurrency(collection.paidAmount)}</span>
                                    ) : (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    <Badge variant="outline" className={`${statusColors[collection.status]} gap-1 font-medium`}>
                                      <StatusIcon className="h-3 w-3" />
                                      {collection.status.charAt(0).toUpperCase() + collection.status.slice(1)}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-center text-sm text-gray-600">
                                    {collection.agentName || "-"}
                                  </TableCell>
                                  <TableCell className="text-right pr-6">
                                    {collection.status !== "paid" && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                          setSelectedCollection(collection)
                                          setPaymentAmount(collection.emiAmount.toString())
                                          setIsRecordPaymentOpen(true)
                                        }}
                                        className="border-blue-200 text-blue-700 hover:bg-blue-50"
                                      >
                                        Collect
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </React.Fragment>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                          <div className="flex flex-col items-center gap-2">
                            <Search className="h-8 w-8 text-gray-300" />
                            <p>No collections found</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                          </div>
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

      {/* Record Payment Dialog */}
      <Dialog open={isRecordPaymentOpen} onOpenChange={setIsRecordPaymentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              {selectedCollection
                ? `Record payment for ${selectedCollection.customerName} - Loan ${selectedCollection.loanId}`
                : "Select a collection to record payment"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCollection && (
              <div className="p-4 rounded-lg bg-gray-50 border">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">EMI Amount:</span>
                  <span className="font-medium">{formatCurrency(selectedCollection.emiAmount)}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Already Paid:</span>
                  <span className="font-medium">{formatCurrency(selectedCollection.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-medium pt-2 border-t border-gray-200">
                  <span>Balance:</span>
                  <span className="text-blue-600">{formatCurrency(selectedCollection.emiAmount - selectedCollection.paidAmount)}</span>
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="amount">Payment Amount</Label>
              <Input
                id="amount"
                type="number"
                placeholder="Enter amount"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="border-gray-200 focus:border-blue-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mode">Payment Mode</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger className="border-gray-200" suppressHydrationWarning>
                  <SelectValue placeholder="Select payment mode" />
                </SelectTrigger>
                <SelectContent suppressHydrationWarning>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes..."
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                className="border-gray-200 focus:border-blue-500"
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsRecordPaymentOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleRecordPayment} 
              disabled={!paymentAmount || !paymentMode || isSubmitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? "Recording..." : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Agent Dialog */}
      <Dialog open={isAssignAgentOpen} onOpenChange={setIsAssignAgentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Agent</DialogTitle>
            <DialogDescription>
              Assign agent to {selectedCollections.length} selected collection{selectedCollections.length > 1 ? 's' : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="agent">Select Agent</Label>
              <Select value={selectedAgent} onValueChange={setSelectedAgent}>
                <SelectTrigger className="border-gray-200" suppressHydrationWarning>
                  <SelectValue placeholder="Select an agent" />
                </SelectTrigger>
                <SelectContent suppressHydrationWarning>
                  {agents.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id}>
                      {agent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setIsAssignAgentOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAssignAgent} 
              disabled={!selectedAgent || isSubmitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? "Assigning..." : "Assign Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}