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
import { Search, Download, IndianRupee, Calendar, TrendingUp, History } from "lucide-react"
import { getRecentPayments } from "@/lib/api-client"

const modeColors: Record<string, string> = {
  cash: "bg-green-100 text-green-800",
  upi: "bg-blue-100 text-blue-800",
  bank_transfer: "bg-purple-100 text-purple-800",
  cheque: "bg-orange-100 text-orange-800",
  card: "bg-pink-100 text-pink-800",
}

export default function CollectionHistoryPage() {
  const [search, setSearch] = useState("")
  const [dateFilter, setDateFilter] = useState("all")
  const [modeFilter, setModeFilter] = useState("all")
  const [collectionHistory, setCollectionHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      const response = await getRecentPayments()
      if (response.success && response.data) {
        setCollectionHistory(response.data)
      }
    } catch (error) {
      console.error('Failed to load history:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredHistory = collectionHistory.filter((item) => {
    const matchesSearch = 
      (item.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
      (item.loanId || '').toLowerCase().includes(search.toLowerCase()) ||
      (item.transaction_id || '').toLowerCase().includes(search.toLowerCase())
    const matchesMode = modeFilter === "all" || item.mode === modeFilter
    
    let matchesDate = true
    if (dateFilter !== "all" && item.date) {
      const today = new Date()
      const itemDate = new Date(item.date)
      const diffDays = Math.floor((today.getTime() - itemDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (dateFilter === "today") matchesDate = diffDays === 0
      else if (dateFilter === "week") matchesDate = diffDays <= 7
      else if (dateFilter === "month") matchesDate = diffDays <= 30
    }
    
    return matchesSearch && matchesMode && matchesDate
  })

  const totalCollected = filteredHistory.reduce((sum, item) => sum + item.amount, 0)
  const transactionCount = filteredHistory.length

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Collection History</h1>
          <p className="text-muted-foreground mt-1">View your past collections and transactions</p>
        </div>
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Collected</CardTitle>
            <IndianRupee className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">₹{totalCollected.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">From filtered results</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Transactions</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{transactionCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Completed collections</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Collection</CardTitle>
            <TrendingUp className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              ₹{transactionCount > 0 ? Math.round(totalCollected / transactionCount).toLocaleString() : 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Per transaction</p>
          </CardContent>
        </Card>
      </div>

      {/* History Table */}
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
          <CardDescription>All your past collection records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, loan ID, or transaction ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-full sm:w-[150px]" suppressHydrationWarning>
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Date" />
              </SelectTrigger>
              <SelectContent suppressHydrationWarning>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
            <Select value={modeFilter} onValueChange={setModeFilter}>
              <SelectTrigger className="w-full sm:w-[150px]" suppressHydrationWarning>
                <SelectValue placeholder="Mode" />
              </SelectTrigger>
              <SelectContent suppressHydrationWarning>
                <SelectItem value="all">All Modes</SelectItem>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="UPI">UPI</SelectItem>
                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                <SelectItem value="Cheque">Cheque</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Loan ID</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Loading history...
                    </TableCell>
                  </TableRow>
                ) : filteredHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No payment history found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredHistory.map((item) => (
                    <TableRow key={item.transaction_id || item.id}>
                      <TableCell className="font-medium">{item.transaction_id || 'N/A'}</TableCell>
                      <TableCell>
                        <div>
                          <div>{item.date ? new Date(item.date).toLocaleDateString() : 'N/A'}</div>
                          <div className="text-sm text-muted-foreground">{item.time || ''}</div>
                        </div>
                      </TableCell>
                      <TableCell>{item.customerName || 'N/A'}</TableCell>
                      <TableCell>{item.loanId || 'N/A'}</TableCell>
                      <TableCell className="font-semibold">₹{(item.amount || 0).toLocaleString()}</TableCell>
                      <TableCell>
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${modeColors[item.mode] || 'bg-gray-100 text-gray-800'}`}>
                          {item.mode ? item.mode.replace('_', ' ').toUpperCase() : 'N/A'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="default">Completed</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
