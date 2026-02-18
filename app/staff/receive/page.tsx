"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  IndianRupee,
  AlertTriangle,
  Eye,
  CheckCheck,
  Ban,
  RefreshCw,
} from "lucide-react"
import {
  getStaffCollections,
  verifyStaffCollection,
  rejectStaffCollection,
  type StaffCollection,
} from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"

const formatCurrency = (value: number) => {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value.toLocaleString()}`
}

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  pending: { label: "Pending", color: "bg-amber-100 text-amber-800", icon: Clock },
  verified: { label: "Verified", color: "bg-emerald-100 text-emerald-800", icon: CheckCircle },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800", icon: XCircle },
}

const modeLabels: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  card: "Card",
}

const rejectionReasons = [
  "Amount mismatch",
  "Wrong customer",
  "Duplicate entry",
  "Invalid receipt",
  "Unauthorized collection",
  "Other",
]

export default function ReceiveCollectionPage() {
  const [collections, setCollections] = useState<StaffCollection[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [selectedCollection, setSelectedCollection] = useState<StaffCollection | null>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [verifyDialogOpen, setVerifyDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [verifyNotes, setVerifyNotes] = useState("")
  const [rejectReason, setRejectReason] = useState("")
  const [rejectNotes, setRejectNotes] = useState("")
  const [actionLoading, setActionLoading] = useState(false)
  const { toast } = useToast()

  const fetchCollections = useCallback(async () => {
    try {
      setLoading(true)
      const statusParam = activeTab !== "all" ? activeTab : undefined
      const result = await getStaffCollections({
        status: statusParam,
        search: searchQuery || undefined,
      })
      if (result.success && result.data) {
        setCollections(result.data)
      }
    } catch (err) {
      console.error("Failed to fetch collections:", err)
    } finally {
      setLoading(false)
    }
  }, [activeTab, searchQuery])

  useEffect(() => {
    fetchCollections()
  }, [fetchCollections])

  const handleVerify = async () => {
    if (!selectedCollection) return
    setActionLoading(true)
    try {
      const result = await verifyStaffCollection(selectedCollection.id, verifyNotes)
      if (result.success) {
        toast({ title: "Collection Verified", description: `₹${selectedCollection.amount} verified successfully` })
        setVerifyDialogOpen(false)
        setVerifyNotes("")
        fetchCollections()
      } else {
        toast({ title: "Error", description: result.error || "Failed to verify", variant: "destructive" })
      }
    } catch {
      toast({ title: "Error", description: "Failed to verify collection", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!selectedCollection || !rejectReason) return
    setActionLoading(true)
    try {
      const result = await rejectStaffCollection(selectedCollection.id, rejectReason, rejectNotes)
      if (result.success) {
        toast({ title: "Collection Rejected", description: `Collection has been rejected`, variant: "destructive" })
        setRejectDialogOpen(false)
        setRejectReason("")
        setRejectNotes("")
        fetchCollections()
      } else {
        toast({ title: "Error", description: result.error || "Failed to reject", variant: "destructive" })
      }
    } catch {
      toast({ title: "Error", description: "Failed to reject collection", variant: "destructive" })
    } finally {
      setActionLoading(false)
    }
  }

  // Stats
  const allCount = collections.length
  const pendingCount = collections.filter(c => c.status === "pending").length
  const verifiedCount = collections.filter(c => c.status === "verified").length
  const rejectedCount = collections.filter(c => c.status === "rejected").length
  const totalAmount = collections.reduce((sum, c) => sum + c.amount, 0)

  const filteredCollections = activeTab === "all"
    ? collections
    : collections.filter(c => c.status === activeTab)

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Receive Collections</h1>
          <p className="text-muted-foreground">Verify and manage agent-collected payments</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchCollections} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Collections</p>
            <p className="text-2xl font-bold">{allCount}</p>
            <p className="text-xs text-muted-foreground">{formatCurrency(totalAmount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-amber-600" />
              <p className="text-sm text-muted-foreground">Pending Verification</p>
            </div>
            <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              <p className="text-sm text-muted-foreground">Verified</p>
            </div>
            <p className="text-2xl font-bold text-emerald-600">{verifiedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="h-4 w-4 text-red-600" />
              <p className="text-sm text-muted-foreground">Rejected</p>
            </div>
            <p className="text-2xl font-bold text-red-600">{rejectedCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by customer, agent, or transaction..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All <Badge variant="secondary" className="ml-2">{allCount}</Badge></TabsTrigger>
          <TabsTrigger value="pending">Pending <Badge variant="destructive" className="ml-2">{pendingCount}</Badge></TabsTrigger>
          <TabsTrigger value="verified">Verified <Badge variant="secondary" className="ml-2">{verifiedCount}</Badge></TabsTrigger>
          <TabsTrigger value="rejected">Rejected <Badge variant="secondary" className="ml-2">{rejectedCount}</Badge></TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6 space-y-4">
                  {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16" />)}
                </div>
              ) : filteredCollections.length === 0 ? (
                <div className="p-8 text-center">
                  <IndianRupee className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground mb-2">No collections found</h3>
                  <p className="text-sm text-muted-foreground">
                    {activeTab === "pending" ? "No pending verifications" : "No collections match your search"}
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {/* Header */}
                  <div className="grid grid-cols-7 gap-4 px-6 py-3 bg-muted/50 text-xs font-medium text-muted-foreground">
                    <span>Customer</span>
                    <span>Agent</span>
                    <span>Amount</span>
                    <span>Mode</span>
                    <span>Date</span>
                    <span>Status</span>
                    <span className="text-right">Actions</span>
                  </div>
                  {filteredCollections.map((collection) => {
                    const statusInfo = statusConfig[collection.status]
                    const StatusIcon = statusInfo.icon
                    return (
                      <div key={collection.id} className="grid grid-cols-7 gap-4 px-6 py-4 items-center hover:bg-muted/30 transition-colors">
                        <div>
                          <p className="text-sm font-medium">{collection.customerName}</p>
                          <p className="text-xs text-muted-foreground">Loan #{collection.loanId}</p>
                        </div>
                        <div>
                          <p className="text-sm">{collection.agentName}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{formatCurrency(collection.amount)}</p>
                          <p className="text-xs text-muted-foreground">EMI #{collection.installmentNo}</p>
                        </div>
                        <div>
                          <Badge variant="outline" className="text-xs">
                            {modeLabels[collection.paymentMode] || collection.paymentMode}
                          </Badge>
                        </div>
                        <div>
                          <p className="text-sm">{new Date(collection.paymentDate).toLocaleDateString()}</p>
                          <p className="text-xs text-muted-foreground">{collection.paymentTime}</p>
                        </div>
                        <div>
                          <Badge className={`text-xs ${statusInfo.color}`}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {statusInfo.label}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setSelectedCollection(collection); setViewDialogOpen(true) }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {collection.status === "pending" && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-emerald-600 hover:text-emerald-700"
                                onClick={() => { setSelectedCollection(collection); setVerifyDialogOpen(true) }}
                              >
                                <CheckCheck className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => { setSelectedCollection(collection); setRejectDialogOpen(true) }}
                              >
                                <Ban className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Collection Details</DialogTitle>
            <DialogDescription>Transaction: {selectedCollection?.transactionId}</DialogDescription>
          </DialogHeader>
          {selectedCollection && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Customer</Label>
                  <p className="font-medium">{selectedCollection.customerName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Agent</Label>
                  <p className="font-medium">{selectedCollection.agentName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Amount</Label>
                  <p className="font-semibold text-lg">{formatCurrency(selectedCollection.amount)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Payment Mode</Label>
                  <p className="font-medium">{modeLabels[selectedCollection.paymentMode] || selectedCollection.paymentMode}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Loan ID</Label>
                  <p className="font-medium">#{selectedCollection.loanId}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Installment</Label>
                  <p className="font-medium">#{selectedCollection.installmentNo}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Date</Label>
                  <p className="font-medium">{new Date(selectedCollection.paymentDate).toLocaleDateString()}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Time</Label>
                  <p className="font-medium">{selectedCollection.paymentTime}</p>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Status</Label>
                <div className="mt-1">
                  <Badge className={statusConfig[selectedCollection.status].color}>
                    {statusConfig[selectedCollection.status].label}
                  </Badge>
                </div>
              </div>
              {selectedCollection.notes && (
                <div>
                  <Label className="text-xs text-muted-foreground">Notes</Label>
                  <p className="text-sm">{selectedCollection.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Verify Dialog */}
      <Dialog open={verifyDialogOpen} onOpenChange={setVerifyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify Collection</DialogTitle>
            <DialogDescription>
              Confirm payment of {selectedCollection && formatCurrency(selectedCollection.amount)} from{" "}
              {selectedCollection?.customerName} collected by {selectedCollection?.agentName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Notes (optional)</Label>
              <Textarea
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                placeholder="Add verification notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setVerifyDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleVerify} disabled={actionLoading} className="bg-emerald-600 hover:bg-emerald-700">
              {actionLoading ? "Verifying..." : "Verify Collection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Collection</DialogTitle>
            <DialogDescription>
              Reject payment of {selectedCollection && formatCurrency(selectedCollection.amount)} from{" "}
              {selectedCollection?.customerName}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Reason for Rejection *</Label>
              <Select value={rejectReason} onValueChange={setRejectReason}>
                <SelectTrigger><SelectValue placeholder="Select reason" /></SelectTrigger>
                <SelectContent>
                  {rejectionReasons.map((reason) => (
                    <SelectItem key={reason} value={reason}>{reason}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Additional Notes</Label>
              <Textarea
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Add additional details..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReject} disabled={actionLoading || !rejectReason}>
              {actionLoading ? "Rejecting..." : "Reject Collection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
