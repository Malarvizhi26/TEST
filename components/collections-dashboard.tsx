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
import { Progress } from "@/components/ui/progress"
import { Search, Users, Target, TrendingUp, Clock, Phone, MapPin } from "lucide-react"
import { 
  getCollectionAssignments, 
  updateCollectionAssignment, 
  getCollectionStats,
  type CollectionAssignmentWithDetails,
  type CollectionStats 
} from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"

export function CollectionsDashboard() {
  const [assignments, setAssignments] = useState<CollectionAssignmentWithDetails[]>([])
  const [stats, setStats] = useState<CollectionStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [selectedAssignment, setSelectedAssignment] = useState<CollectionAssignmentWithDetails | null>(null)
  const [showUpdateDialog, setShowUpdateDialog] = useState(false)
  const { toast } = useToast()

  const [updateData, setUpdateData] = useState({
    status: "",
    notes: "",
    amount_collected: "",
    payment_method: "cash" as const,
    transaction_id: ""
  })

  useEffect(() => {
    fetchData()
  }, [statusFilter, priorityFilter])

  const fetchData = async () => {
    setLoading(true)
    try {
      const filters: any = {}
      if (statusFilter !== "all") filters.status = statusFilter
      if (priorityFilter !== "all") filters.priority = priorityFilter
      
      const [assignmentsResponse, statsResponse] = await Promise.all([
        getCollectionAssignments(filters),
        getCollectionStats()
      ])

      if (assignmentsResponse.success && assignmentsResponse.data) {
        setAssignments(assignmentsResponse.data)
      }

      if (statsResponse.success && statsResponse.data) {
        setStats(statsResponse.data)
      }
    } catch (error) {
      console.error("API Error:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateAssignment = async () => {
    if (!selectedAssignment) return

    try {
      const response = await updateCollectionAssignment(selectedAssignment.id, {
        status: updateData.status as any,
        notes: updateData.notes || undefined,
        amount_collected: updateData.amount_collected || undefined,
        payment_method: updateData.payment_method,
        transaction_id: updateData.transaction_id || undefined
      })

      if (response.success) {
        toast({
          title: "Success",
          description: "Collection assignment updated successfully"
        })
        setShowUpdateDialog(false)
        setSelectedAssignment(null)
        setUpdateData({
          status: "",
          notes: "",
          amount_collected: "",
          payment_method: "cash",
          transaction_id: ""
        })
        fetchData()
      } else {
        toast({
          title: "Error",
          description: response.error || "Failed to update assignment",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update assignment",
        variant: "destructive"
      })
    }
  }

  const openUpdateDialog = (assignment: CollectionAssignmentWithDetails) => {
    setSelectedAssignment(assignment)
    setUpdateData({
      status: assignment.status,
      notes: assignment.notes || "",
      amount_collected: "",
      payment_method: "cash",
      transaction_id: ""
    })
    setShowUpdateDialog(true)
  }

  const filteredAssignments = assignments.filter(assignment =>
    assignment.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    assignment.customer_phone.includes(searchTerm) ||
    assignment.loan_id.toString().includes(searchTerm) ||
    assignment.agent_name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusBadge = (status: string) => {
    const variants = {
      assigned: "secondary",
      in_progress: "default",
      completed: "default",
      failed: "destructive"
    } as const
    return <Badge variant={variants[status as keyof typeof variants] || "secondary"}>{status.replace('_', ' ')}</Badge>
  }

  const getPriorityBadge = (priority: string) => {
    const colors = {
      low: "bg-green-100 text-green-800",
      medium: "bg-yellow-100 text-yellow-800",
      high: "bg-orange-100 text-orange-800",
      urgent: "bg-red-100 text-red-800"
    }
    return (
      <Badge className={colors[priority as keyof typeof colors] || "bg-gray-100 text-gray-800"}>
        {priority.toUpperCase()}
      </Badge>
    )
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      {stats ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Assigned</p>
                  <p className="text-2xl font-bold">{stats.total_assigned}</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed Today</p>
                  <p className="text-2xl font-bold text-green-600">{stats.completed_today}</p>
                </div>
                <Target className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Collection Rate</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.collection_rate}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Amount Collected</p>
                  <p className="text-2xl font-bold text-green-600">₹{parseFloat(stats.total_collected_amount).toLocaleString()}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Assigned</p>
                  <p className="text-2xl font-bold">25</p>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed Today</p>
                  <p className="text-2xl font-bold text-green-600">8</p>
                </div>
                <Target className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Collection Rate</p>
                  <p className="text-2xl font-bold text-blue-600">72%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Amount Collected</p>
                  <p className="text-2xl font-bold text-green-600">₹2,45,000</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Collection Progress */}
      {stats ? (
        <Card>
          <CardHeader>
            <CardTitle>Collection Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span>Collected: ₹{parseFloat(stats.total_collected_amount).toLocaleString()}</span>
                <span>Target: ₹{parseFloat(stats.target_amount).toLocaleString()}</span>
              </div>
              <Progress 
                value={(parseFloat(stats.total_collected_amount) / parseFloat(stats.target_amount)) * 100} 
                className="h-3"
              />
              <p className="text-sm text-gray-600">
                {stats.collection_rate}% of target achieved
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Collection Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span>Collected: ₹2,45,000</span>
                <span>Target: ₹3,50,000</span>
              </div>
              <Progress value={70} className="h-3" />
              <p className="text-sm text-gray-600">70% of target achieved</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Collection Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Collection Assignments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search by customer, agent, or loan ID..."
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
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Loan ID</TableHead>
                  <TableHead>EMI Amount</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead>Days Overdue</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAssignments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {assignments.length === 0 ? "No collection assignments found" : "No matching assignments"}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAssignments.map((assignment) => (
                    <TableRow key={assignment.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{assignment.customer_name}</div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {assignment.customer_phone}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {assignment.customer_address?.substring(0, 30)}...
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{assignment.loan_id}</TableCell>
                      <TableCell className="font-medium">₹{parseFloat(assignment.emi_amount).toLocaleString()}</TableCell>
                      <TableCell>{new Date(assignment.due_date).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={assignment.days_overdue > 30 ? "destructive" : assignment.days_overdue > 7 ? "secondary" : "default"}>
                          {assignment.days_overdue} days
                        </Badge>
                      </TableCell>
                      <TableCell>{getPriorityBadge(assignment.priority)}</TableCell>
                      <TableCell>{assignment.agent_name}</TableCell>
                      <TableCell>{getStatusBadge(assignment.status)}</TableCell>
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