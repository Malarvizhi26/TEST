"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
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
import {
  Search,
  Users,
  MapPin,
  IndianRupee,
  UserPlus,
  RefreshCw,
  Phone,
  Mail,
  LayoutGrid,
  List,
} from "lucide-react"
import {
  getStaffAgents,
  getUnassignedCustomers,
  assignCustomersToAgent,
  type StaffAgent,
  type UnassignedCustomer,
} from "@/lib/api-client"
import { useToast } from "@/hooks/use-toast"

const formatCurrency = (value: number) => {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value.toLocaleString()}`
}

const statusColors: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800",
  inactive: "bg-gray-100 text-gray-800",
  on_leave: "bg-amber-100 text-amber-800",
}

export default function AgentAssignmentPage() {
  const [agents, setAgents] = useState<StaffAgent[]>([])
  const [unassigned, setUnassigned] = useState<UnassignedCustomer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<StaffAgent | null>(null)
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<number[]>([])
  const [assignLoading, setAssignLoading] = useState(false)
  const { toast } = useToast()

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const [agentsResult, unassignedResult] = await Promise.all([
        getStaffAgents(),
        getUnassignedCustomers(),
      ])
      if (agentsResult.success && agentsResult.data) setAgents(agentsResult.data)
      if (unassignedResult.success && unassignedResult.data) setUnassigned(unassignedResult.data)
    } catch (err) {
      console.error("Failed to fetch data:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleOpenAssignDialog = (agent: StaffAgent) => {
    setSelectedAgent(agent)
    setSelectedCustomerIds([])
    setAssignDialogOpen(true)
  }

  const toggleCustomer = (customerId: number) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(customerId)
        ? prev.filter((id) => id !== customerId)
        : [...prev, customerId]
    )
  }

  const handleAssign = async () => {
    if (!selectedAgent || selectedCustomerIds.length === 0) return
    setAssignLoading(true)
    try {
      const result = await assignCustomersToAgent(selectedAgent.id, selectedCustomerIds)
      if (result.success) {
        toast({
          title: "Customers Assigned",
          description: `${selectedCustomerIds.length} customer(s) assigned to ${selectedAgent.name}`,
        })
        setAssignDialogOpen(false)
        fetchData()
      } else {
        toast({ title: "Error", description: result.error || "Failed to assign", variant: "destructive" })
      }
    } catch {
      toast({ title: "Error", description: "Failed to assign customers", variant: "destructive" })
    } finally {
      setAssignLoading(false)
    }
  }

  const filteredAgents = agents.filter(
    (a) =>
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          {[...Array(3)].map((_, i) => <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-20 mb-2" /><Skeleton className="h-8 w-16" /></CardContent></Card>)}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => <Card key={i}><CardContent className="p-6"><Skeleton className="h-40" /></CardContent></Card>)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Agent Assignment</h1>
          <p className="text-muted-foreground">Manage agent workloads and assign customers</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Agents</p>
            <p className="text-2xl font-bold">{agents.length}</p>
            <p className="text-xs text-muted-foreground">{agents.filter(a => a.status === "active").length} active</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Unassigned Customers</p>
            <p className="text-2xl font-bold text-amber-600">{unassigned.length}</p>
            <p className="text-xs text-muted-foreground">Pending assignment</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Assignments</p>
            <p className="text-2xl font-bold">{agents.reduce((sum, a) => sum + a.totalAssigned, 0)}</p>
            <p className="text-xs text-muted-foreground">{agents.reduce((sum, a) => sum + a.completed, 0)} completed</p>
          </CardContent>
        </Card>
      </div>

      {/* Search + View Toggle */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search agents by name, area, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center border rounded-md">
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("grid")}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="sm"
            onClick={() => setViewMode("list")}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Agent Cards / List */}
      {filteredAgents.length === 0 ? (
        <div className="text-center py-12">
          <Users className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground">No agents found</h3>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgents.map((agent) => (
            <Card key={agent.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{agent.name}</CardTitle>
                  <Badge className={statusColors[agent.status] || ""}>{agent.status}</Badge>
                </div>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {agent.area}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{agent.phone || "N/A"}</span>
                  <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{agent.email}</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded bg-muted/50">
                    <p className="text-lg font-bold">{agent.totalAssigned}</p>
                    <p className="text-xs text-muted-foreground">Assigned</p>
                  </div>
                  <div className="p-2 rounded bg-emerald-50">
                    <p className="text-lg font-bold text-emerald-600">{agent.completed}</p>
                    <p className="text-xs text-muted-foreground">Done</p>
                  </div>
                  <div className="p-2 rounded bg-amber-50">
                    <p className="text-lg font-bold text-amber-600">{agent.pending}</p>
                    <p className="text-xs text-muted-foreground">Pending</p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Monthly Collection</span>
                    <span className="font-medium">{formatCurrency(agent.monthlyCollection)}</span>
                  </div>
                  <Progress
                    value={Math.min((agent.monthlyCollection / (agent.collectionTarget || 1)) * 100, 100)}
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Target: {formatCurrency(agent.collectionTarget)}</p>
                </div>

                <Button
                  className="w-full"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenAssignDialog(agent)}
                  disabled={unassigned.length === 0}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Assign Customers ({unassigned.length} available)
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y">
              <div className="grid grid-cols-8 gap-4 px-6 py-3 bg-muted/50 text-xs font-medium text-muted-foreground">
                <span>Name</span>
                <span>Area</span>
                <span>Status</span>
                <span>Assigned</span>
                <span>Completed</span>
                <span>Pending</span>
                <span>Monthly</span>
                <span className="text-right">Actions</span>
              </div>
              {filteredAgents.map((agent) => (
                <div key={agent.id} className="grid grid-cols-8 gap-4 px-6 py-4 items-center hover:bg-muted/30">
                  <div>
                    <p className="text-sm font-medium">{agent.name}</p>
                    <p className="text-xs text-muted-foreground">{agent.email}</p>
                  </div>
                  <span className="text-sm">{agent.area}</span>
                  <Badge className={`text-xs ${statusColors[agent.status] || ""}`}>{agent.status}</Badge>
                  <span className="text-sm font-medium">{agent.totalAssigned}</span>
                  <span className="text-sm font-medium text-emerald-600">{agent.completed}</span>
                  <span className="text-sm font-medium text-amber-600">{agent.pending}</span>
                  <span className="text-sm font-medium">{formatCurrency(agent.monthlyCollection)}</span>
                  <div className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenAssignDialog(agent)}
                      disabled={unassigned.length === 0}
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assign Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="max-w-lg max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Assign Customers to {selectedAgent?.name}</DialogTitle>
            <DialogDescription>
              Select customers to assign to this agent. Area: {selectedAgent?.area}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] overflow-y-auto space-y-3 py-2">
            {unassigned.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No unassigned customers available</p>
            ) : (
              unassigned.map((customer) => (
                <div
                  key={customer.customerId}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedCustomerIds.includes(customer.customerId)
                      ? "border-primary bg-primary/5"
                      : "hover:bg-muted/50"
                  }`}
                  onClick={() => toggleCustomer(customer.customerId)}
                >
                  <Checkbox
                    checked={selectedCustomerIds.includes(customer.customerId)}
                    onCheckedChange={() => toggleCustomer(customer.customerId)}
                  />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{customer.name}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                      <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{customer.phone}</span>
                      {customer.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{customer.city}</span>}
                    </div>
                    <div className="flex gap-1 mt-1">
                      {customer.loans.map((loan) => (
                        <Badge key={loan.loanId} variant="outline" className="text-xs">
                          {loan.applicationNo || `Loan #${loan.loanId}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={assignLoading || selectedCustomerIds.length === 0}>
              {assignLoading ? "Assigning..." : `Assign ${selectedCustomerIds.length} Customer(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
