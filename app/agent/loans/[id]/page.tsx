"use client"

import { use } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { 
  User, 
  Phone, 
  MapPin, 
  IndianRupee, 
  Calendar, 
  ArrowLeft,
  FileText,
  Clock
} from "lucide-react"
import Link from "next/link"

// Mock loan data - in real app, fetch from API
const getLoanData = (id: string) => ({
  id,
  customerName: "Rajesh Kumar",
  phone: "+91 98765 43210",
  email: "rajesh.kumar@email.com",
  address: "123 MG Road, Koramangala, Bangalore - 560034",
  loanAmount: 150000,
  disbursementDate: "2025-06-15",
  tenure: 24,
  interestRate: 18,
  emiAmount: 5500,
  totalEMIs: 24,
  paidEMIs: 16,
  pendingEMIs: 8,
  nextDueDate: "2026-01-28",
  status: "active",
  overdueAmount: 0,
  totalPaid: 88000,
  totalPayable: 132000,
})

const emiSchedule = [
  { emiNo: 14, dueDate: "2025-11-15", amount: 5500, status: "paid", paidDate: "2025-11-14" },
  { emiNo: 15, dueDate: "2025-12-15", amount: 5500, status: "paid", paidDate: "2025-12-15" },
  { emiNo: 16, dueDate: "2026-01-15", amount: 5500, status: "paid", paidDate: "2026-01-14" },
  { emiNo: 17, dueDate: "2026-01-28", amount: 5500, status: "upcoming", paidDate: null },
  { emiNo: 18, dueDate: "2026-02-15", amount: 5500, status: "pending", paidDate: null },
  { emiNo: 19, dueDate: "2026-03-15", amount: 5500, status: "pending", paidDate: null },
]

export default function LoanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const loan = getLoanData(id)
  const progressPercentage = (loan.paidEMIs / loan.totalEMIs) * 100

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/agent/loans">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Loan Details</h1>
          <p className="text-muted-foreground mt-1">Loan ID: {loan.id}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Customer Info */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Customer Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-2xl font-bold text-foreground">{loan.customerName}</p>
              <Badge variant={loan.status === "active" ? "default" : "destructive"} className="mt-2">
                {loan.status === "active" ? "Active" : "Overdue"}
              </Badge>
            </div>
            
            <div className="space-y-3 pt-4 border-t border-border">
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground">{loan.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground">{loan.email}</span>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                <span className="text-foreground">{loan.address}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button className="flex-1" asChild>
                <Link href={`/agent/collect?loan=${loan.id}`}>
                  <IndianRupee className="h-4 w-4 mr-2" />
                  Collect
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <a href={`tel:${loan.phone.replace(/\s/g, '')}`}>
                  <Phone className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Loan Summary */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5" />
              Loan Summary
            </CardTitle>
            <CardDescription>Loan disbursed on {new Date(loan.disbursementDate).toLocaleDateString()}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Loan Amount</span>
                  <span className="font-semibold">₹{loan.loanAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Interest Rate</span>
                  <span className="font-semibold">{loan.interestRate}% p.a.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tenure</span>
                  <span className="font-semibold">{loan.tenure} months</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">EMI Amount</span>
                  <span className="font-semibold">₹{loan.emiAmount.toLocaleString()}</span>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Payable</span>
                  <span className="font-semibold">₹{loan.totalPayable.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Paid</span>
                  <span className="font-semibold text-accent">₹{loan.totalPaid.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remaining</span>
                  <span className="font-semibold">₹{(loan.totalPayable - loan.totalPaid).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Next Due Date</span>
                  <span className="font-semibold">{new Date(loan.nextDueDate).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Repayment Progress</span>
                <span className="text-sm text-muted-foreground">{loan.paidEMIs} of {loan.totalEMIs} EMIs paid</span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
              <p className="text-sm text-muted-foreground mt-2">{progressPercentage.toFixed(0)}% complete</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* EMI Schedule */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            EMI Schedule
          </CardTitle>
          <CardDescription>Recent and upcoming EMI payments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>EMI No.</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Paid Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {emiSchedule.map((emi) => (
                  <TableRow key={emi.emiNo}>
                    <TableCell className="font-medium">EMI #{emi.emiNo}</TableCell>
                    <TableCell>{new Date(emi.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell>₹{emi.amount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          emi.status === "paid" ? "default" : 
                          emi.status === "upcoming" ? "secondary" : "outline"
                        }
                      >
                        {emi.status === "paid" && "Paid"}
                        {emi.status === "upcoming" && "Upcoming"}
                        {emi.status === "pending" && "Pending"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {emi.paidDate ? new Date(emi.paidDate).toLocaleDateString() : "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
