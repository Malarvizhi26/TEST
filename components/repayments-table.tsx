"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Search, Plus, IndianRupee, Calendar, Filter } from "lucide-react"
import { getRepayments, recordRepayment, type RepaymentWithDetails } from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"

export function RepaymentsTable() {
  const [repayments, setRepayments] = useState<RepaymentWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [paymentMethodFilter, setPaymentMethodFilter] = useState("all")
  const [showRecordDialog, setShowRecordDialog] = useState(false)
  const { toast } = useToast()

  const [newRepayment, setNewRepayment] = useState({
    loan_id: "",
    schedule_id: "",
    amount_paid: "",
    payment_method: "cash" as const,
    transaction_id: "",
    notes: ""
  })

  useEffect(() => {
    fetchRepayments()
  }, [statusFilter, paymentMethodFilter])

  const fetchRepayments = async () => {
    setLoading(true)
    try {
      const filters: any = {}
      if (statusFilter !== "all") filters.status = statusFilter
      if (paymentMethodFilter !== "all") filters.payment_method = paymentMethodFilter
      
      const response = await getRepayments(filters)
      if (response.success && response.data) {
        setRepayments(response.data)
      }
    } catch (error) {
      console.error("API Error:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleRecordRepayment = async () => {
    try {
      const response = await recordRepayment({
        loan_id: parseInt(newRepayment.loan_id),
        schedule_id: parseInt(newRepayment.schedule_id),
        amount_paid: newRepayment.amount_paid,
        payment_method: newRepayment.payment_method,
        transaction_id: newRepayment.transaction_id || undefined,
        notes: newRepayment.notes || undefined
      })

      if (response.success) {
        toast({
          title: "Success",
          description: "Repayment recorded successfully"
        })
        setShowRecordDialog(false)
        setNewRepayment({
          loan_id: "",
          schedule_id: "",
          amount_paid: "",
          payment_method: "cash",
          transaction_id: "",
          notes: ""
        })
        fetchRepayments()
      } else {
        toast({
          title: "Error",
          description: response.error || "Failed to record repayment",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to record repayment",
        variant: "destructive"
      })
    }
  }

  const filteredRepayments = loading ? [] : repayments.filter(repayment =>
    repayment.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    repayment.customer_phone.includes(searchTerm) ||
    repayment.loan_id.toString().includes(searchTerm)
  )

  const getStatusBadge = (status: string) => {
    const variants = {
      completed: "default",
      pending: "secondary",
      failed: "destructive",
      paid: "default"
    } as const
    return <Badge variant={variants[status as keyof typeof variants] || "secondary"}>{status}</Badge>
  }

  const getPaymentMethodBadge = (method: string) => {
    const colors = {
      cash: "bg-green-100 text-green-800",
      bank_transfer: "bg-blue-100 text-blue-800",
      cheque: "bg-yellow-100 text-yellow-800",
      online: "bg-purple-100 text-purple-800",
      upi: "bg-indigo-100 text-indigo-800"
    }
    return (
      <Badge className={colors[method as keyof typeof colors] || "bg-gray-100 text-gray-800"}>
        {method.replace('_', ' ').toUpperCase()}
      </Badge>
    )
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Repayments & Collections</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <IndianRupee className="h-5 w-5" />
            Repayments & Collections
          </CardTitle>
          <Dialog open={showRecordDialog} onOpenChange={setShowRecordDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Record New Repayment</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="loan_id">Loan ID</Label>
                    <Input
                      id="loan_id"
                      value={newRepayment.loan_id}
                      onChange={(e) => setNewRepayment({...newRepayment, loan_id: e.target.value})}
                      placeholder="Enter loan ID"
                    />
                  </div>
                  <div>
                    <Label htmlFor="schedule_id">Schedule ID</Label>
                    <Input
                      id="schedule_id"
                      value={newRepayment.schedule_id}
                      onChange={(e) => setNewRepayment({...newRepayment, schedule_id: e.target.value})}
                      placeholder="Enter schedule ID"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="amount_paid">Amount Paid</Label>
                    <Input
                      id="amount_paid"
                      type="number"
                      value={newRepayment.amount_paid}
                      onChange={(e) => setNewRepayment({...newRepayment, amount_paid: e.target.value})}
                      placeholder="Enter amount"
                    />
                  </div>
                  <div>
                    <Label htmlFor="payment_method">Payment Method</Label>
                    <Select value={newRepayment.payment_method} onValueChange={(value: any) => setNewRepayment({...newRepayment, payment_method: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                        <SelectItem value="upi">UPI</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="transaction_id">Transaction ID (Optional)</Label>
                  <Input
                    id="transaction_id"
                    value={newRepayment.transaction_id}
                    onChange={(e) => setNewRepayment({...newRepayment, transaction_id: e.target.value})}
                    placeholder="Enter transaction ID"
                  />
                </div>
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={newRepayment.notes}
                    onChange={(e) => setNewRepayment({...newRepayment, notes: e.target.value})}
                    placeholder="Add any notes"
                  />
                </div>
                <Button onClick={handleRecordRepayment} className="w-full">
                  Record Repayment
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search by customer name, phone, or loan ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={paymentMethodFilter} onValueChange={setPaymentMethodFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Methods</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
              <SelectItem value="cheque">Cheque</SelectItem>
              <SelectItem value="online">Online</SelectItem>
              <SelectItem value="upi">UPI</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Loan ID</TableHead>
                <TableHead>EMI #</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Transaction ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto"></div>
                    </TableCell>
                  </TableRow>
                ) : filteredRepayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {repayments.length === 0 ? "No repayments found" : "No matching repayments"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRepayments.map((repayment) => (
                    <TableRow key={repayment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{repayment.customer_name}</div>
                          <div className="text-sm text-gray-500">{repayment.customer_phone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{repayment.loan_id}</TableCell>
                      <TableCell>{repayment.installment_number}</TableCell>
                      <TableCell className="font-medium">₹{parseFloat(repayment.amount_paid).toLocaleString()}</TableCell>
                      <TableCell>{getPaymentMethodBadge(repayment.payment_method)}</TableCell>
                      <TableCell>{new Date(repayment.payment_date).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(repayment.status)}</TableCell>
                      <TableCell className="font-mono text-sm">{repayment.transaction_id || "-"}</TableCell>
                    </TableRow>
                  ))
                )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}