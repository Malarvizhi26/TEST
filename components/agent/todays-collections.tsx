"use client"

import { useEffect, useState } from "react"
import { 
  Phone, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  IndianRupee,
  ChevronRight,
  Loader2
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { getTodaysCollections, updateCollectionStatus, type Collection } from "@/lib/api-client"

type CollectionStatus = "pending" | "collected" | "partial" | "not_available"

const statusConfig = {
  pending: { label: "Pending", variant: "outline" as const, icon: Clock },
  collected: { label: "Collected", variant: "default" as const, icon: CheckCircle2 },
  partial: { label: "Partial", variant: "secondary" as const, icon: AlertCircle },
  not_available: { label: "Not Available", variant: "destructive" as const, icon: AlertCircle },
}

export function TodaysCollections() {
  const [collections, setCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCollection, setSelectedCollection] = useState<Collection | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [amountCollected, setAmountCollected] = useState<number | "">("")
  const [paymentMode, setPaymentMode] = useState("cash")

  useEffect(() => {
    const fetchCollections = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getTodaysCollections()
        if (response.success && response.data) {
          setCollections(response.data)
        } else {
          setError(response.error || "Failed to fetch collections")
        }
      } catch (err) {
        setError("Error fetching collections")
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchCollections()
  }, [])

  const handleCollect = (collection: Collection) => {
    setSelectedCollection(collection)
    setAmountCollected(collection.emiAmount)
    setPaymentMode("cash")
    setDialogOpen(true)
  }

  const handleSubmitPayment = async () => {
    if (!selectedCollection || !amountCollected) return
    try {
      setSubmitting(true)
      const response = await updateCollectionStatus(
        selectedCollection.id,
        "collected",
        typeof amountCollected === "number" ? amountCollected : parseInt(amountCollected)
      )
      if (response.success) {
        setCollections(
          collections.map((c) =>
            c.id === selectedCollection.id ? { ...c, status: "collected" } : c
          )
        )
        setDialogOpen(false)
      } else {
        setError(response.error || "Failed to record payment")
      }
    } catch (err) {
      console.error("Error submitting payment:", err)
      setError("Error recording payment")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Card className="bg-card border-border">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-lg font-semibold text-card-foreground">Today's Collections</CardTitle>
          <Badge variant="secondary" className="font-normal">{collections.length} assignments</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-lg m-4">{error}</div>
          )}
          <div className="divide-y divide-border">
            {loading ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4">
                  <div className="flex-1">
                    <Skeleton className="h-4 w-32 mb-2" />
                    <Skeleton className="h-3 w-24 mb-2" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </div>
              ))
            ) : collections.length > 0 ? (
              collections.map((collection) => {
                const status = statusConfig[collection.status as CollectionStatus]
                const StatusIcon = status.icon
                return (
                  <div key={collection.id} className="flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-card-foreground truncate">{collection.customerName}</p>
                        <Badge variant={status.variant} className="text-xs">
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{collection.loanId}</p>
                      <p className="text-xs text-muted-foreground mt-1">{collection.customerPhone}</p>
                    </div>
                    <div className="flex items-center gap-4 ml-4">
                      <div className="text-right">
                        <p className="font-semibold text-card-foreground flex items-center justify-end">
                          <IndianRupee className="h-4 w-4" />
                          {collection.emiAmount.toLocaleString()}
                        </p>
                        <p className="text-xs text-muted-foreground">EMI Amount</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="outline" className="h-8 w-8 bg-transparent" asChild>
                          <a href={`tel:${collection.customerPhone}`}>
                            <Phone className="h-4 w-4" />
                          </a>
                        </Button>
                        {collection.status === "pending" && (
                          <Button size="sm" onClick={() => handleCollect(collection)}>
                            Collect
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="p-12 text-center">
                <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-secondary/50 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-medium text-card-foreground mb-2">No collections today</h3>
                <p className="text-sm text-muted-foreground">All caught up! No EMI collections scheduled for today.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Collection</DialogTitle>
            <DialogDescription>
              Record payment for {selectedCollection?.customerName} - {selectedCollection?.loanId}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Collection Amount</Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="amount"
                  type="number"
                  placeholder={selectedCollection?.emiAmount.toString()}
                  className="pl-9"
                  value={amountCollected}
                  onChange={(e) => setAmountCollected(e.target.value ? parseInt(e.target.value) : "")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mode">Payment Mode</Label>
              <Select value={paymentMode} onValueChange={setPaymentMode}>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleSubmitPayment} disabled={submitting || !amountCollected}>
              {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
