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
import { Search, AlertTriangle, IndianRupee, Phone, Clock, Calendar, Filter, ChevronDown, ChevronRight } from "lucide-react"
import Link from "next/link"
import React from "react"
import { getEMICollections } from "@/lib/api-client"

const priorityConfig = {
  critical: { label: "Critical", color: "destructive" as const, description: "> 15 days overdue" },
  high: { label: "High", color: "destructive" as const, description: "10-15 days overdue" },
  medium: { label: "Medium", color: "secondary" as const, description: "5-10 days overdue" },
  low: { label: "Low", color: "outline" as const, description: "< 5 days overdue" },
}

export default function PendingDuesPage() {
  const [search, setSearch] = useState("")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [pendingDues, setPendingDues] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedCustomers, setExpandedCustomers] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadPendingDues()
  }, [])

  const loadPendingDues = async () => {
    try {
      const response = await getEMICollections({ status: 'overdue' })
      if (!response.success || !response.data) {
        console.error('Failed to load pending dues:', response.error)
        setPendingDues([])
        return
      }
      
      const dues = response.data.map((schedule: any) => {
        const dueDate = new Date(schedule.dueDate)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        dueDate.setHours(0, 0, 0, 0)
        
        const daysOverdue = Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
        
        // Only include if actually overdue (daysOverdue > 0)
        if (daysOverdue <= 0) return null
        
        let priority = 'low'
        if (daysOverdue > 15) priority = 'critical'
        else if (daysOverdue > 10) priority = 'high'
        else if (daysOverdue > 5) priority = 'medium'
        
        return {
          id: schedule.id,
          loanId: schedule.loanId,
          customerName: schedule.customerName,
          phone: schedule.customerPhone,
          emiAmount: schedule.emiAmount,
          totalOverdue: schedule.emiAmount,
          dueDate: schedule.dueDate,
          daysOverdue,
          priority
        }
      }).filter(Boolean)
      
      setPendingDues(dues)
    } catch (error) {
      console.error('Failed to load pending dues:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredDues = pendingDues.filter((due) => {
    const matchesSearch = 
      (due.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
      (due.loanId || '').toLowerCase().includes(search.toLowerCase()) ||
      (due.phone || '').includes(search)
    const matchesPriority = priorityFilter === "all" || due.priority === priorityFilter
    return matchesSearch && matchesPriority
  })

  // Group by customer
  const groupedByCustomer = filteredDues.reduce((acc, due) => {
    const key = `${due.customerName}-${due.loanId}`
    if (!acc[key]) {
      acc[key] = {
        customerName: due.customerName,
        phone: due.phone,
        loanId: due.loanId,
        dues: [],
        totalOverdue: 0,
        maxDaysOverdue: 0,
        priority: 'low'
      }
    }
    acc[key].dues.push(due)
    acc[key].totalOverdue += due.totalOverdue
    if (due.daysOverdue > acc[key].maxDaysOverdue) {
      acc[key].maxDaysOverdue = due.daysOverdue
      acc[key].priority = due.priority
    }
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

  const totalOverdue = customerGroups.reduce((sum, g) => sum + g.totalOverdue, 0)
  const criticalCount = customerGroups.filter(g => g.priority === "critical").length
  const highCount = customerGroups.filter(g => g.priority === "high").length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Pending Dues</h1>
        <p className="text-muted-foreground mt-1">Outstanding EMI payments requiring attention</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Overdue</CardTitle>
            <IndianRupee className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">₹{totalOverdue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">{customerGroups.length} customers</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Critical Cases</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{criticalCount}</div>
            <p className="text-xs text-muted-foreground mt-1">{">"}15 days overdue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">High Priority</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-500">{highCount}</div>
            <p className="text-xs text-muted-foreground mt-1">10-15 days overdue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg. Overdue</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {customerGroups.length > 0 ? Math.round(customerGroups.reduce((sum, g) => sum + g.maxDaysOverdue, 0) / customerGroups.length) : 0} days
            </div>
            <p className="text-xs text-muted-foreground mt-1">Average delay</p>
          </CardContent>
        </Card>
      </div>

      {/* Priority Legend */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-6">
            {Object.entries(priorityConfig).map(([key, config]) => (
              <div key={key} className="flex items-center gap-2">
                <Badge variant={config.color}>{config.label}</Badge>
                <span className="text-sm text-muted-foreground">{config.description}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Pending Dues Table */}
      <Card>
        <CardHeader>
          <CardTitle>Outstanding Dues</CardTitle>
          <CardDescription>Customers with pending EMI payments</CardDescription>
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
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-full sm:w-[180px]" suppressHydrationWarning>
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter priority" />
              </SelectTrigger>
              <SelectContent suppressHydrationWarning>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Customer / Loan</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Total Overdue</TableHead>
                  <TableHead>Overdue EMIs</TableHead>
                  <TableHead>Days Overdue</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customerGroups.map((group) => {
                  const key = `${group.customerName}-${group.loanId}`
                  const isExpanded = expandedCustomers.has(key)
                  return (
                    <React.Fragment key={key}>
                      {/* Customer Summary Row */}
                      <TableRow className="cursor-pointer hover:bg-muted/50" onClick={() => toggleCustomer(key)}>
                        <TableCell>
                          {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{group.customerName}</div>
                            <div className="text-sm text-muted-foreground">{group.loanId} • {group.phone}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={priorityConfig[group.priority as keyof typeof priorityConfig].color}>
                            {priorityConfig[group.priority as keyof typeof priorityConfig].label}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold text-destructive">
                          ₹{group.totalOverdue.toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{group.dues.length} EMI{group.dues.length > 1 ? "s" : ""}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-destructive">
                            <Clock className="h-3 w-3" />
                            {group.maxDaysOverdue} days
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" asChild onClick={(e) => e.stopPropagation()}>
                            <a href={`tel:${(group.phone || '').replace(/\s/g, '')}`}>
                              <Phone className="h-4 w-4" />
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                      
                      {/* Expanded EMI Rows */}
                      {isExpanded && group.dues.map((due: any) => (
                        <TableRow key={due.id} className="bg-muted/30">
                          <TableCell></TableCell>
                          <TableCell className="pl-8">
                            <div className="text-sm text-muted-foreground">
                              EMI Due: {new Date(due.dueDate).toLocaleDateString()}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={priorityConfig[due.priority as keyof typeof priorityConfig].color} className="text-xs">
                              {priorityConfig[due.priority as keyof typeof priorityConfig].label}
                            </Badge>
                          </TableCell>
                          <TableCell>₹{due.emiAmount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline">1 EMI</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-destructive text-sm">
                              <Clock className="h-3 w-3" />
                              {due.daysOverdue} days
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" asChild>
                              <Link href={`/agent/collect?loan=${due.loanId.replace('L', '')}`}>
                                Collect
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </React.Fragment>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
