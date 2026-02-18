"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getAllLoans, LoanResponseFromAPI, PaginatedResponse } from "@/lib/api-client"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Search, Filter, RefreshCw, Eye, FileText, Users, IndianRupee, TrendingUp, Clock, CheckCircle2, AlertTriangle, XCircle, Pause, Calendar, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react"

export function LoanApplicationsList() {
  const [applications, setApplications] = useState<LoanResponseFromAPI[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [mounted, setMounted] = useState(false)
  const [userRole, setUserRole] = useState<string>("")
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize, setPageSize] = useState(20)
  const [ordering, setOrdering] = useState("-created_at")

  useEffect(() => {
    setMounted(true)
    // Get user role from localStorage
    const user = localStorage.getItem("user")
    if (user) {
      try {
        const userData = JSON.parse(user)
        setUserRole(userData.role || "")
      } catch (e) {
        console.error("Error parsing user data:", e)
      }
    }
  }, [])

  useEffect(() => {
    setCurrentPage(1) // Reset to first page when filter changes
    fetchApplications()
  }, [filterStatus, ordering])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      setCurrentPage(1) // Reset to first page when searching
      fetchApplications()
    }, 500)
    return () => clearTimeout(delayedSearch)
  }, [searchQuery])

  useEffect(() => {
    fetchApplications()
  }, [currentPage, pageSize])

  const fetchApplications = async () => {
    setIsLoading(true)
    setError("")
    
    try {
      const result = await getAllLoans({
        loan_status: filterStatus !== "all" ? filterStatus : undefined,
        page: currentPage,
        page_size: pageSize,
        search: searchQuery.trim() || undefined,
        ordering: ordering,
      })

      if (result.success && result.data) {
        setApplications(result.data.results)
        setTotalCount(result.data.count)
      } else {
        setError(result.error || "Failed to fetch loan applications")
        setApplications([])
        setTotalCount(0)
      }
    } catch (err) {
      setError("Error loading loan applications")
      setApplications([])
      setTotalCount(0)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSort = (field: string) => {
    // Toggle between ascending and descending
    if (ordering === field) {
      setOrdering(`-${field}`)
    } else if (ordering === `-${field}`) {
      setOrdering(field)
    } else {
      setOrdering(`-${field}`)
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  const getStatusConfig = (status: string) => {
    const statusConfig: Record<string, { className: string; label: string; icon: React.ElementType }> = {
      pending: { 
        className: "bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 border-amber-200 shadow-sm", 
        label: "Pending Review", 
        icon: Clock 
      },
      active: { 
        className: "bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 border-emerald-200 shadow-sm", 
        label: "Active", 
        icon: CheckCircle2 
      },
      approved: { 
        className: "bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border-blue-200 shadow-sm", 
        label: "Approved", 
        icon: CheckCircle2 
      },
      rejected: { 
        className: "bg-gradient-to-r from-red-50 to-rose-50 text-red-700 border-red-200 shadow-sm", 
        label: "Rejected", 
        icon: XCircle 
      },
      overdue: { 
        className: "bg-gradient-to-r from-red-50 to-pink-50 text-red-700 border-red-200 shadow-sm", 
        label: "Overdue", 
        icon: AlertTriangle 
      },
      closed: { 
        className: "bg-gradient-to-r from-gray-50 to-slate-50 text-gray-700 border-gray-200 shadow-sm", 
        label: "Closed", 
        icon: Pause 
      },
    }

    return statusConfig[status] || { 
      className: "bg-gradient-to-r from-gray-50 to-slate-50 text-gray-700 border-gray-200 shadow-sm", 
      label: status, 
      icon: FileText 
    }
  }

  const getStatusBadge = (status: string) => {
    const config = getStatusConfig(status)
    const IconComponent = config.icon
    
    return (
      <Badge variant="outline" className={`${config.className} font-medium px-3 py-1 flex items-center gap-1.5`}>
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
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
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  // Calculate stats (use totalCount for overall stats, current page for detailed stats)
  const totalApplications = totalCount
  const pendingApplications = applications.filter(app => app.loan_status === 'pending').length
  const activeLoans = applications.filter(app => app.loan_status === 'active').length
  const totalAmount = applications.reduce((sum, app) => sum + parseFloat(app.principal_amount), 0)

  return (
    <div className="space-y-8">
      {/* Enhanced Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2 text-gray-600">
              <div className="p-1.5 bg-blue-100 rounded-md">
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              Total Applications
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-gray-900">{totalApplications}</CardTitle>
            <div className="text-xs text-gray-500 mt-1">All time applications</div>
          </CardHeader>
        </Card>
        
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-amber-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2 text-gray-600">
              <div className="p-1.5 bg-amber-100 rounded-md">
                <Clock className="h-4 w-4 text-amber-600" />
              </div>
              Pending Review
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-amber-600">{pendingApplications}</CardTitle>
            <div className="text-xs text-amber-600 mt-1">Requires attention</div>
          </CardHeader>
        </Card>
        
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-emerald-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2 text-gray-600">
              <div className="p-1.5 bg-emerald-100 rounded-md">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              Active Loans
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-emerald-600">{activeLoans}</CardTitle>
            <div className="text-xs text-emerald-600 mt-1">Currently disbursed</div>
          </CardHeader>
        </Card>
        
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-indigo-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center gap-2 text-gray-600">
              <div className="p-1.5 bg-indigo-100 rounded-md">
                <IndianRupee className="h-4 w-4 text-indigo-600" />
              </div>
              Total Portfolio
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-indigo-600">{formatCurrency(totalAmount)}</CardTitle>
            <div className="text-xs text-indigo-600 mt-1">Loan portfolio value</div>
          </CardHeader>
        </Card>
      </div>

      {/* Enhanced Main Table */}
      <Card className="border-0 shadow-xl bg-white">
        <CardHeader className="border-b border-gray-100 bg-gradient-to-r from-gray-50 to-blue-50">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 rounded-md">
                  <FileText className="h-4 w-4 text-blue-600" />
                </div>
                Loan Applications Registry
              </CardTitle>
              <CardDescription className="mt-1">Comprehensive view of all loan applications with advanced filtering</CardDescription>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search by name, ID, or type..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-full sm:w-72 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-44 border-gray-200 focus:border-blue-500">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Button 
                onClick={fetchApplications} 
                variant="outline" 
                disabled={isLoading}
                className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="m-6 mb-0 border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="font-medium">{error}</AlertDescription>
            </Alert>
          )}

          {/* Loading State */}
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <Skeleton className="h-12 w-12 rounded-lg" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-4 w-1/2" />
                  </div>
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gradient-to-r from-gray-50 to-blue-50">
                  <TableRow className="border-gray-200">
                    <TableHead className="font-semibold text-gray-700 pl-6">Loan Details</TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSort("customer_name")}
                        className="h-8 px-2 hover:bg-blue-100"
                      >
                        Customer Information
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">Loan Type</TableHead>
                    <TableHead className="font-semibold text-gray-700 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSort("principal_amount")}
                        className="h-8 px-2 hover:bg-blue-100"
                      >
                        Principal Amount
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700 text-center">Tenure</TableHead>
                    <TableHead className="font-semibold text-gray-700 text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSort("loan_status")}
                        className="h-8 px-2 hover:bg-blue-100"
                      >
                        Status
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSort("created_at")}
                        className="h-8 px-2 hover:bg-blue-100"
                      >
                        Application Date
                        <ArrowUpDown className="ml-1 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead className="font-semibold text-gray-700 text-right pr-6">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.length > 0 ? (
                    applications.map((loan, index) => (
                      <TableRow 
                        key={loan.loan_id} 
                        className={`border-gray-100 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                        }`}
                      >
                        <TableCell className="pl-6">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                              <FileText className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <div className="font-semibold text-gray-900">#{loan.loan_id}</div>
                              <div className="text-sm text-gray-500">Loan Application</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <div className="font-medium text-gray-900">{loan.customer.name}</div>
                            <div className="text-sm text-gray-500 flex items-center gap-1">
                              <span>📞</span>
                              {loan.customer.phone}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            {loan.loan_type.name}
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-gray-900 text-right text-lg">
                          {formatCurrency(loan.principal_amount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="inline-flex items-center px-2 py-1 rounded-md bg-blue-50 text-blue-700 text-sm font-medium">
                            {loan.tenure} months
                          </div>
                        </TableCell>
                        <TableCell className="text-center">{getStatusBadge(loan.loan_status)}</TableCell>
                        <TableCell className="text-gray-600">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(loan.created_at)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right pr-6">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300 transition-all shadow-sm"
                          >
                            <Link href={`${userRole === "collection_agent" ? "/agent" : "/admin"}/loan-applications/${loan.loan_id}`}>
                              <Eye className="h-3 w-3" />
                              View Details
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-16">
                        <div className="flex flex-col items-center gap-4">
                          <div className="p-4 bg-gray-100 rounded-full">
                            <FileText className="h-8 w-8 text-gray-400" />
                          </div>
                          <div className="space-y-2">
                            <p className="text-lg font-medium text-gray-900">No loan applications found</p>
                            <p className="text-sm text-gray-500">Try adjusting your search criteria or filters to find applications</p>
                          </div>
                          <Button 
                            onClick={() => {
                              setSearchQuery("")
                              setFilterStatus("all")
                            }}
                            variant="outline"
                            className="mt-2"
                          >
                            Clear Filters
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
              
              {/* Pagination Controls */}
              {totalCount > pageSize && (
                <div className="flex items-center justify-between px-6 py-4 border-t">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalCount)} of {totalCount} results</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum: number
                        if (totalPages <= 5) {
                          pageNum = i + 1
                        } else if (currentPage <= 3) {
                          pageNum = i + 1
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i
                        } else {
                          pageNum = currentPage - 2 + i
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={currentPage === pageNum ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                            className="w-8 h-8 p-0"
                          >
                            {pageNum}
                          </Button>
                        )
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
