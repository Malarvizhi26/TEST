"use client"

import React from "react"
import { useState, useEffect, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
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
} from "@/components/ui/dialog"
import { 
  IndianRupee, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  Search, 
  Camera, 
  FileText,
  MapPinned,
  Printer,
  Share2,
  Download,
  Clock,
  CreditCard,
  Banknote,
  Smartphone,
  Building2,
  AlertCircle,
  Receipt,
  PenLine
} from "lucide-react"
import { getEMICollections, collectEMIPayment } from "@/lib/api-client"

interface LoanData {
  loan_id: number
  customerName: string
  phone: string
  address: string
  loanAmount: number
  schedules: any[]
}

const paymentModes = [
  { value: "cash", label: "Cash", icon: Banknote },
  { value: "upi", label: "UPI", icon: Smartphone },
  { value: "bank_transfer", label: "Bank Transfer", icon: Building2 },
  { value: "cheque", label: "Cheque", icon: CreditCard },
]

function CollectPageContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const loanIdParam = searchParams.get("loan")
  
  const [loans, setLoans] = useState<LoanData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCustomer, setSelectedCustomer] = useState<LoanData | null>(null)
  const [search, setSearch] = useState("")
  const [amount, setAmount] = useState("")
  const [paymentMode, setPaymentMode] = useState("")
  const [transactionRef, setTransactionRef] = useState("")
  const [notes, setNotes] = useState("")
  const [showSuccess, setShowSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [step, setStep] = useState<"select" | "details" | "confirm">("select")
  const [receiptNumber, setReceiptNumber] = useState("")
  const [captureLocation, setCaptureLocation] = useState(true)
  const [capturePhoto, setCapturePhoto] = useState(false)
  const [captureSignature, setCaptureSignature] = useState(false)
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locationError, setLocationError] = useState("")

  useEffect(() => {
    loadLoans()
  }, [])

  useEffect(() => {
    if (loanIdParam && loans.length > 0) {
      const loan = loans.find(l => l.loan_id === parseInt(loanIdParam))
      if (loan) {
        handleCustomerSelect(loan)
      }
    }
  }, [loanIdParam, loans])

  const loadLoans = async () => {
    try {
      const response = await getEMICollections()
      if (!response.success || !response.data) {
        console.error('Failed to load collections:', response.error)
        setLoans([])
        return
      }
      const collections = response.data
      const groupedByLoan = collections.reduce((acc: any, schedule: any) => {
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
    const overdueAmount = overdueSchedules.reduce((sum, s) => sum + (s.emiAmount || 0), 0)
    const nextDue = loan.schedules.find(s => s.status !== 'paid')
    const emiAmount = nextDue?.emiAmount || 0
    const outstandingAmount = loan.schedules.filter(s => s.status !== 'paid').reduce((sum, s) => sum + (s.emiAmount || 0), 0)
    
    return {
      totalEMIs,
      paidEMIs,
      pendingEMIs,
      overdueAmount,
      nextDueDate: nextDue?.dueDate || null,
      emiAmount,
      outstandingAmount,
      nextScheduleId: nextDue?.id
    }
  }

  const filteredLoans = loans.filter((loan) => 
    (loan.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
    `L${loan.loan_id}`.toLowerCase().includes(search.toLowerCase()) ||
    (loan.phone || '').includes(search)
  )

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          })
          setLocationError("")
        },
        (error) => {
          setLocationError("Unable to get location. Please enable GPS.")
        }
      )
    }
  }

  const handleCustomerSelect = (loan: LoanData) => {
    setSelectedCustomer(loan)
    const stats = getLoanStats(loan)
    setAmount(stats.emiAmount.toString())
    setStep("details")
    if (captureLocation) {
      getLocation()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCustomer || !amount || !paymentMode) return

    setIsSubmitting(true)
    try {
      const stats = getLoanStats(selectedCustomer)
      const response = await collectEMIPayment(
        stats.nextScheduleId,
        parseFloat(amount),
        paymentMode
      )
      
      if (response.success) {
        const receipt = `RCP${Date.now().toString().slice(-8)}`
        setReceiptNumber(receipt)
        setShowSuccess(true)
        await loadLoans() // Reload data
      } else {
        alert('Failed to collect payment: ' + response.error)
      }
    } catch (error) {
      console.error('Payment collection error:', error)
      alert('Failed to collect payment')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleSuccessClose = () => {
    setShowSuccess(false)
    setSelectedCustomer(null)
    setAmount("")
    setPaymentMode("")
    setTransactionRef("")
    setNotes("")
    setStep("select")
    setReceiptNumber("")
    router.push("/agent/collect")
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    const receiptData = `
RECEIPT: ${receiptNumber}
Customer: ${selectedCustomer?.customerName}
Loan ID: L${selectedCustomer?.loan_id}
Amount: ₹${Number(amount).toLocaleString()}
Mode: ${paymentMode?.replace("_", " ")}
Date: ${new Date().toLocaleString("en-IN")}
    `.trim()
    
    const blob = new Blob([receiptData], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `receipt-${receiptNumber}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleShare = async () => {
    const shareData = {
      title: 'Payment Receipt',
      text: `Receipt ${receiptNumber}\nCustomer: ${selectedCustomer?.customerName}\nAmount: ₹${Number(amount).toLocaleString()}\nDate: ${new Date().toLocaleDateString("en-IN")}`
    }
    
    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch (err) {
        console.log('Share cancelled')
      }
    } else {
      navigator.clipboard.writeText(shareData.text)
      alert('Receipt details copied to clipboard!')
    }
  }

  const handleNewCollection = () => {
    handleSuccessClose()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Collection Submission</h1>
          <p className="text-muted-foreground mt-1">Record and submit customer EMI payments</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
          </Badge>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4">
        {[
          { key: "select", label: "Select Customer" },
          { key: "details", label: "Payment Details" },
          { key: "confirm", label: "Confirm & Submit" },
        ].map((s, index) => (
          <React.Fragment key={s.key}>
            <div className="flex items-center gap-2">
              <div className={`h-8 w-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step === s.key 
                  ? "bg-accent text-accent-foreground" 
                  : (step === "details" && s.key === "select") || (step === "confirm" && s.key !== "confirm")
                    ? "bg-accent/20 text-accent"
                    : "bg-secondary text-muted-foreground"
              }`}>
                {index + 1}
              </div>
              <span className={`text-sm font-medium hidden sm:inline ${
                step === s.key ? "text-foreground" : "text-muted-foreground"
              }`}>
                {s.label}
              </span>
            </div>
            {index < 2 && (
              <div className={`w-12 h-0.5 ${
                (step === "details" && index === 0) || (step === "confirm")
                  ? "bg-accent"
                  : "bg-border"
              }`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {step === "select" && (
        <Card>
          <CardHeader>
            <CardTitle>Select Customer</CardTitle>
            <CardDescription>Choose a customer from your assigned list to collect payment</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, loan ID, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="all">All ({loans.length})</TabsTrigger>
                <TabsTrigger value="overdue">Overdue ({loans.filter(l => getLoanStats(l).overdueAmount > 0).length})</TabsTrigger>
                <TabsTrigger value="today">Due Today (0)</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-4">
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading loans...</div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {filteredLoans.map((loan) => (
                      <CustomerCard 
                        key={loan.loan_id} 
                        loan={loan}
                        stats={getLoanStats(loan)}
                        onSelect={handleCustomerSelect}
                        selected={selectedCustomer?.loan_id === loan.loan_id}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="overdue" className="mt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredLoans.filter(l => getLoanStats(l).overdueAmount > 0).map((loan) => (
                    <CustomerCard 
                      key={loan.loan_id} 
                      loan={loan}
                      stats={getLoanStats(loan)}
                      onSelect={handleCustomerSelect}
                      selected={selectedCustomer?.loan_id === loan.loan_id}
                    />
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="today" className="mt-4">
                <div className="text-center py-8 text-muted-foreground">
                  No payments due today
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {step === "details" && selectedCustomer && (() => {
        const stats = getLoanStats(selectedCustomer)
        return (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Customer Summary */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-lg">Customer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center pb-4 border-b border-border">
                <div className="h-16 w-16 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-3">
                  <User className="h-8 w-8 text-accent" />
                </div>
                <h3 className="font-semibold text-lg">{selectedCustomer.customerName}</h3>
                <Badge variant="outline" className="mt-1">L{selectedCustomer.loan_id}</Badge>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedCustomer.phone}</span>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <span>{selectedCustomer.address}</span>
                </div>
                {stats.nextDueDate && (
                  <div className="flex items-center gap-3 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>Due: {new Date(stats.nextDueDate).toLocaleDateString("en-IN")}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Loan Amount:</span>
                  <span className="font-medium">₹{selectedCustomer.loanAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Outstanding:</span>
                  <span className="font-medium">₹{stats.outstandingAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">EMI Progress:</span>
                  <span className="font-medium">{stats.paidEMIs}/{stats.totalEMIs}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-2 mt-2">
                  <div 
                    className="bg-accent h-2 rounded-full" 
                    style={{ width: `${(stats.paidEMIs / stats.totalEMIs) * 100}%` }}
                  />
                </div>
              </div>

              {stats.overdueAmount > 0 && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="h-4 w-4" />
                    <span className="font-medium text-sm">Overdue Amount</span>
                  </div>
                  <p className="text-lg font-bold text-destructive mt-1">
                    ₹{stats.overdueAmount.toLocaleString()}
                  </p>
                </div>
              )}

              <Button 
                variant="outline" 
                className="w-full bg-transparent"
                onClick={() => setStep("select")}
              >
                Change Customer
              </Button>
            </CardContent>
          </Card>

          {/* Payment Form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Payment Details</CardTitle>
              <CardDescription>Enter collection amount and payment method</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => { e.preventDefault(); setStep("confirm"); }} className="space-y-6">
                {/* Amount */}
                <div className="space-y-3">
                  <Label htmlFor="amount">Collection Amount *</Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="amount"
                      type="number"
                      placeholder="Enter amount"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="pl-10 text-lg h-12"
                      required
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAmount(stats.emiAmount.toString())}
                      className={amount === stats.emiAmount.toString() ? "border-accent" : ""}
                    >
                      EMI: ₹{stats.emiAmount.toLocaleString()}
                    </Button>
                    {stats.overdueAmount > 0 && (
                      <>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAmount(stats.overdueAmount.toString())}
                          className={amount === stats.overdueAmount.toString() ? "border-accent" : ""}
                        >
                          Overdue: ₹{stats.overdueAmount.toLocaleString()}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAmount((stats.emiAmount + stats.overdueAmount).toString())}
                          className={amount === (stats.emiAmount + stats.overdueAmount).toString() ? "border-accent" : ""}
                        >
                          Total: ₹{(stats.emiAmount + stats.overdueAmount).toLocaleString()}
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Payment Mode */}
                <div className="space-y-3">
                  <Label>Payment Mode *</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {paymentModes.map((mode) => (
                      <div
                        key={mode.value}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-all text-center ${
                          paymentMode === mode.value 
                            ? "border-accent bg-accent/10" 
                            : "border-border hover:border-accent/50"
                        }`}
                        onClick={() => setPaymentMode(mode.value)}
                      >
                        <mode.icon className={`h-6 w-6 mx-auto mb-2 ${
                          paymentMode === mode.value ? "text-accent" : "text-muted-foreground"
                        }`} />
                        <span className={`text-sm font-medium ${
                          paymentMode === mode.value ? "text-foreground" : "text-muted-foreground"
                        }`}>
                          {mode.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Transaction Reference (for non-cash) */}
                {paymentMode && paymentMode !== "cash" && (
                  <div className="space-y-2">
                    <Label htmlFor="transactionRef">
                      {paymentMode === "upi" ? "UPI Transaction ID" : 
                       paymentMode === "bank_transfer" ? "Transaction Reference" : 
                       "Cheque Number"} *
                    </Label>
                    <Input
                      id="transactionRef"
                      placeholder={`Enter ${paymentMode === "upi" ? "UPI ID" : paymentMode === "bank_transfer" ? "reference" : "cheque number"}`}
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      required
                    />
                  </div>
                )}

                {/* Collection Options */}
                <div className="space-y-3">
                  <Label>Collection Options</Label>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <MapPinned className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-sm">Capture Location</p>
                          <p className="text-xs text-muted-foreground">Record GPS coordinates</p>
                        </div>
                      </div>
                      <Checkbox 
                        checked={captureLocation} 
                        onCheckedChange={(checked) => {
                          setCaptureLocation(checked as boolean)
                          if (checked) getLocation()
                        }}
                      />
                    </div>
                    {captureLocation && (
                      <div className="ml-8 text-sm">
                        {location ? (
                          <Badge variant="outline" className="gap-1">
                            <MapPin className="h-3 w-3" />
                            {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                          </Badge>
                        ) : locationError ? (
                          <span className="text-destructive">{locationError}</span>
                        ) : (
                          <span className="text-muted-foreground">Fetching location...</span>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <Camera className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-sm">Capture Photo</p>
                          <p className="text-xs text-muted-foreground">Take payment proof photo</p>
                        </div>
                      </div>
                      <Checkbox 
                        checked={capturePhoto} 
                        onCheckedChange={(checked) => setCapturePhoto(checked as boolean)}
                      />
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center gap-3">
                        <PenLine className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium text-sm">Customer Signature</p>
                          <p className="text-xs text-muted-foreground">Digital signature confirmation</p>
                        </div>
                      </div>
                      <Checkbox 
                        checked={captureSignature} 
                        onCheckedChange={(checked) => setCaptureSignature(checked as boolean)}
                      />
                    </div>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="Add any collection notes or remarks..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <Button 
                    type="button" 
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => setStep("select")}
                  >
                    Back
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1"
                    disabled={!amount || !paymentMode || (paymentMode !== "cash" && !transactionRef)}
                  >
                    Review & Submit
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        )
      })()}

      {step === "confirm" && selectedCustomer && (() => {
        const stats = getLoanStats(selectedCustomer)
        return (
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>Confirm Collection</CardTitle>
            <CardDescription>Review the details before submitting</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Summary */}
            <div className="p-4 rounded-lg bg-secondary/50 space-y-4">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-accent/20 flex items-center justify-center">
                    <User className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="font-medium">{selectedCustomer.customerName}</p>
                    <p className="text-sm text-muted-foreground">L{selectedCustomer.loan_id}</p>
                  </div>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Collection Amount</span>
                  <span className="font-bold text-xl text-accent">₹{Number(amount).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Mode</span>
                  <span className="font-medium capitalize">{paymentMode?.replace("_", " ")}</span>
                </div>
                {transactionRef && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Reference</span>
                    <span className="font-medium">{transactionRef}</span>
                  </div>
                )}
                {location && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Location</span>
                    <Badge variant="outline" className="gap-1">
                      <MapPin className="h-3 w-3" />
                      Captured
                    </Badge>
                  </div>
                )}
                {notes && (
                  <div className="pt-2 border-t border-border">
                    <span className="text-muted-foreground text-sm">Notes:</span>
                    <p className="text-sm mt-1">{notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Confirmation checkbox */}
            <div className="flex items-start gap-3 p-4 rounded-lg border border-border">
              <Checkbox id="confirm" className="mt-0.5" />
              <label htmlFor="confirm" className="text-sm leading-relaxed">
                I confirm that I have collected <strong>₹{Number(amount).toLocaleString()}</strong> from{" "}
                <strong>{selectedCustomer.customerName}</strong> via{" "}
                <strong className="capitalize">{paymentMode?.replace("_", " ")}</strong> and the details above are correct.
              </label>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button 
                type="button" 
                variant="outline"
                className="flex-1 bg-transparent"
                onClick={() => setStep("details")}
              >
                Back to Edit
              </Button>
              <Button 
                className="flex-1"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Submit Collection
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
        )
      })()}

      {/* Success Dialog with Receipt */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 rounded-full bg-accent/20 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-accent" />
              </div>
            </div>
            <DialogTitle className="text-center text-xl">Collection Successful!</DialogTitle>
            <DialogDescription className="text-center">
              Payment has been recorded successfully
            </DialogDescription>
          </DialogHeader>

          {/* Receipt Preview */}
          <div className="p-4 rounded-lg border border-dashed border-border bg-secondary/30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-accent" />
                <span className="font-semibold">Receipt</span>
              </div>
              <Badge variant="outline">{receiptNumber}</Badge>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Customer</span>
                <span className="font-medium">{selectedCustomer?.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Loan ID</span>
                <span className="font-medium">L{selectedCustomer?.loan_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-bold text-accent">₹{Number(amount).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mode</span>
                <span className="font-medium capitalize">{paymentMode?.replace("_", " ")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span className="font-medium">{new Date().toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" size="sm" className="gap-1 bg-transparent" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" size="sm" className="gap-1 bg-transparent" onClick={handleShare}>
              <Share2 className="h-4 w-4" />
              Share
            </Button>
            <Button variant="outline" size="sm" className="gap-1 bg-transparent" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>

          <div className="flex gap-3 pt-2">
            <Button 
              variant="outline" 
              className="flex-1 bg-transparent"
              onClick={() => router.push("/agent/summary")}
            >
              View Summary
            </Button>
            <Button 
              className="flex-1"
              onClick={handleNewCollection}
            >
              New Collection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CustomerCard({ 
  loan,
  stats,
  onSelect, 
  selected 
}: { 
  loan: LoanData
  stats: ReturnType<typeof CollectPageContent extends () => any ? any : never>
  onSelect: (loan: LoanData) => void
  selected: boolean 
}) {
  const isOverdue = stats.overdueAmount > 0
  
  return (
    <div
      className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
        selected
          ? "border-accent bg-accent/5"
          : isOverdue
            ? "border-destructive/30 hover:border-destructive/50"
            : "border-border hover:border-accent/50"
      }`}
      onClick={() => onSelect(loan)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{loan.customerName}</span>
            {isOverdue && (
              <Badge variant="destructive" className="text-[10px] px-1.5">Overdue</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">L{loan.loan_id} | {loan.phone}</p>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{loan.address}</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-lg">₹{stats.emiAmount.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">EMI Amount</p>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3 w-3" />
          {stats.nextDueDate ? `Due: ${new Date(stats.nextDueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}` : 'No due date'}
        </div>
        {isOverdue && (
          <span className="text-xs font-medium text-destructive">
            +₹{stats.overdueAmount.toLocaleString()} overdue
          </span>
        )}
      </div>
    </div>
  )
}

export default function CollectPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64">Loading...</div>}>
      <CollectPageContent />
    </Suspense>
  )
}
