"use client"

import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  UserCog,
  Users,
  Target,
  IndianRupee,
  Phone,
  Mail,
  MapPin,
} from "lucide-react"
import { 
  getAgents, 
  createAgent, 
  updateAgent, 
  getAgentPerformance,
  Agent,
  AgentStatus 
} from "@/lib/api-client"

const statusColors: Record<AgentStatus, string> = {
  active: "bg-emerald-100 text-emerald-800 border-emerald-200",
  inactive: "bg-gray-100 text-gray-800 border-gray-200",
  on_leave: "bg-amber-100 text-amber-800 border-amber-200",
}

const statusLabels: Record<AgentStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  on_leave: "On Leave",
}

export default function AgentManagementPage() {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [createError, setCreateError] = useState("")
  const [updateError, setUpdateError] = useState("")
  const [mounted, setMounted] = useState(false)
  
  // Form state for new agent
  const [newAgent, setNewAgent] = useState({
    name: "",
    email: "",
    phone: "",
    area: "",
    collectionTarget: 0
  })

  // Form state for edit agent
  const [editAgent, setEditAgent] = useState({
    name: "",
    phone: "",
    area: "",
    status: "active" as AgentStatus,
    collectionTarget: 0
  })

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    fetchAgents()
  }, [statusFilter])

  useEffect(() => {
    const delayedSearch = setTimeout(() => {
      fetchAgents()
    }, 500)
    return () => clearTimeout(delayedSearch)
  }, [searchQuery])

  const fetchAgents = async () => {
    setLoading(true)
    setError("")
    
    try {
      const result = await getAgents({
        status: statusFilter !== "all" ? statusFilter : undefined,
        limit: 100,
      })

      if (result.success && result.data) {
        let filteredData = result.data
        
        // Client-side search if query exists
        if (searchQuery.trim()) {
          filteredData = result.data.filter(agent => 
            agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            agent.agentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
            agent.area.toLowerCase().includes(searchQuery.toLowerCase())
          )
        }
        
        setAgents(filteredData)
      } else {
        setError(result.error || "Failed to fetch agents")
      }
    } catch (err) {
      setError("Error loading agents")
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = () => {
    if (selectedAgent) {
      setAgents((prev) => prev.filter((a) => a.id !== selectedAgent.id))
      setIsDeleteDialogOpen(false)
      setSelectedAgent(null)
    }
  }

  const handleCreateAgent = async () => {
    setIsCreating(true)
    setCreateError("")
    
    try {
      const result = await createAgent(newAgent)
      
      if (result.success && result.data) {
        // Add the new agent to the list
        setAgents((prev) => [result.data, ...prev])
        setIsAddDialogOpen(false)
        resetForm()
      } else {
        setCreateError(result.error || "Failed to create agent")
      }
    } catch (error) {
      setCreateError("Network error occurred")
    } finally {
      setIsCreating(false)
    }
  }

  const resetForm = () => {
    setNewAgent({
      name: "",
      email: "",
      phone: "",
      area: "",
      collectionTarget: 0
    })
    setCreateError("")
  }

  const handleEditAgent = async () => {
    if (!selectedAgent) return
    
    setIsUpdating(true)
    setUpdateError("")
    
    try {
      const result = await updateAgent(selectedAgent.id, editAgent)
      
      if (result.success) {
        setAgents((prev) => prev.map(a => 
          a.id === selectedAgent.id 
            ? { ...a, ...editAgent }
            : a
        ))
        setIsEditDialogOpen(false)
        setSelectedAgent(null)
      } else {
        setUpdateError(result.error || "Failed to update agent")
      }
    } catch (error) {
      setUpdateError("Network error occurred")
    } finally {
      setIsUpdating(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    if (!mounted) return ''
    return new Date(dateString).toLocaleDateString("en-IN")
  }

  const totalAgents = agents.length
  const activeAgents = agents.filter((a) => a.status === "active").length
  const totalCustomers = agents.reduce((sum, a) => sum + a.assignedCustomers, 0)
  const totalCollection = agents.reduce((sum, a) => sum + a.collectionAchieved, 0)

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Agent Management</h2>
            <p className="text-sm text-muted-foreground">
              Manage collection agents and their assignments
            </p>
          </div>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Agent
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <UserCog className="h-4 w-4" />
                Total Agents
              </CardDescription>
              <CardTitle className="text-3xl">{totalAgents}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-600" />
                Active Agents
              </CardDescription>
              <CardTitle className="text-3xl text-emerald-600">{activeAgents}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-600" />
                Assigned Customers
              </CardDescription>
              <CardTitle className="text-3xl text-blue-600">{totalCustomers}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-emerald-600" />
                Total Collection
              </CardDescription>
              <CardTitle className="text-2xl text-emerald-600">{formatCurrency(totalCollection)}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle>All Agents</CardTitle>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search agents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 w-full sm:w-64"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-40">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agent</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Area</TableHead>
                      <TableHead>Customers</TableHead>
                      <TableHead>Collection</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {agents.length > 0 ? (
                      agents.map((agent) => {
                        const collectionRate = agent.collectionTarget > 0 
                          ? Math.round((agent.collectionAchieved / agent.collectionTarget) * 100) 
                          : 0
                        return (
                          <TableRow key={agent.id}>
                            <TableCell>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback className="text-xs">
                                    {(agent.name || "").split(" ").map(n => n[0]).join("").toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-medium">{agent.name}</div>
                                  <div className="text-sm text-muted-foreground">{agent.agentId}</div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="flex items-center gap-1 text-sm">
                                  <Phone className="h-3 w-3" />
                                  {agent.phone}
                                </div>
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Mail className="h-3 w-3" />
                                  {agent.email}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                {agent.area}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-center">
                                <div className="font-medium">{agent.assignedCustomers}</div>
                                <div className="text-xs text-muted-foreground">assigned</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="space-y-1">
                                <div className="flex justify-between text-sm">
                                  <span>{formatCurrency(agent.collectionAchieved)}</span>
                                  <span className="text-muted-foreground">{collectionRate}%</span>
                                </div>
                                <Progress value={collectionRate} className="h-1" />
                                <div className="text-xs text-muted-foreground">
                                  Target: {formatCurrency(agent.collectionTarget)}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={statusColors[agent.status]}>
                                {statusLabels[agent.status]}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild suppressHydrationWarning>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="h-4 w-4" />
                                    <span className="sr-only">Actions</span>
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedAgent(agent)
                                      setIsViewDialogOpen(true)
                                    }}
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedAgent(agent)
                                      setEditAgent({
                                        name: agent.name,
                                        phone: agent.phone,
                                        area: agent.area,
                                        status: agent.status,
                                        collectionTarget: agent.collectionTarget
                                      })
                                      setIsEditDialogOpen(true)
                                    }}
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Agent
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setSelectedAgent(agent)
                                      setIsDeleteDialogOpen(true)
                                    }}
                                    className="text-red-600"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        )
                      })
                    ) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                          No agents found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* View Agent Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Agent Profile</DialogTitle>
            <DialogDescription>
              Agent ID: {selectedAgent?.agentId}
            </DialogDescription>
          </DialogHeader>
          {selectedAgent && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl">
                    {(selectedAgent.name || "").split(" ").map((n) => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-xl font-semibold">{selectedAgent.name}</h3>
                  <p className="text-muted-foreground">{selectedAgent.area}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Email</Label>
                  <p className="font-medium">{selectedAgent.email}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Phone</Label>
                  <p className="font-medium">{selectedAgent.phone}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Assigned Customers</Label>
                  <p className="font-medium">{selectedAgent.assignedCustomers}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <Badge variant="outline" className={statusColors[selectedAgent.status]}>
                    {statusLabels[selectedAgent.status]}
                  </Badge>
                </div>
                <div>
                  <Label className="text-muted-foreground">Joined Date</Label>
                  <p className="font-medium">{formatDate(selectedAgent.joinedDate)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Last Active</Label>
                  <p className="font-medium">{formatDate(selectedAgent.lastActive)}</p>
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Collection Progress</Label>
                <div className="mt-2 space-y-2">
                  <Progress 
                    value={(selectedAgent.collectionAchieved / selectedAgent.collectionTarget) * 100} 
                    className="h-3" 
                  />
                  <div className="flex justify-between text-sm">
                    <span>Achieved: {formatCurrency(selectedAgent.collectionAchieved)}</span>
                    <span>Target: {formatCurrency(selectedAgent.collectionTarget)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              Close
            </Button>
            <Button onClick={() => {
              if (selectedAgent) {
                setEditAgent({
                  name: selectedAgent.name,
                  phone: selectedAgent.phone,
                  area: selectedAgent.area,
                  status: selectedAgent.status,
                  collectionTarget: selectedAgent.collectionTarget
                })
                setIsViewDialogOpen(false)
                setIsEditDialogOpen(true)
              }
            }}>Edit Profile</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Agent Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        setIsAddDialogOpen(open)
        if (!open) resetForm()
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Agent</DialogTitle>
            <DialogDescription>
              Create a new collection agent profile
            </DialogDescription>
          </DialogHeader>
          {createError && (
            <Alert variant="destructive">
              <AlertDescription>{createError}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  placeholder="Enter full name" 
                  value={newAgent.name}
                  onChange={(e) => setNewAgent(prev => ({...prev, name: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input 
                  id="phone" 
                  placeholder="+91 XXXXX XXXXX" 
                  value={newAgent.phone}
                  onChange={(e) => setNewAgent(prev => ({...prev, phone: e.target.value}))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="agent@loanflow.com" 
                value={newAgent.email}
                onChange={(e) => setNewAgent(prev => ({...prev, email: e.target.value}))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="area">Assigned Area</Label>
                <Input 
                  id="area" 
                  placeholder="Mumbai - Central" 
                  value={newAgent.area}
                  onChange={(e) => setNewAgent(prev => ({...prev, area: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="target">Monthly Target</Label>
                <Input 
                  id="target" 
                  type="number" 
                  placeholder="500000" 
                  value={newAgent.collectionTarget || ""}
                  onChange={(e) => setNewAgent(prev => ({...prev, collectionTarget: Number(e.target.value)}))}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} disabled={isCreating}>
              Cancel
            </Button>
            <Button onClick={handleCreateAgent} disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Agent Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
        setIsEditDialogOpen(open)
        if (!open) {
          setUpdateError("")
          setSelectedAgent(null)
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Agent</DialogTitle>
            <DialogDescription>
              Update agent information for {selectedAgent?.name}
            </DialogDescription>
          </DialogHeader>
          {updateError && (
            <Alert variant="destructive">
              <AlertDescription>{updateError}</AlertDescription>
            </Alert>
          )}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input 
                  id="edit-name" 
                  placeholder="Enter full name" 
                  value={editAgent.name}
                  onChange={(e) => setEditAgent(prev => ({...prev, name: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input 
                  id="edit-phone" 
                  placeholder="+91 XXXXX XXXXX" 
                  value={editAgent.phone}
                  onChange={(e) => setEditAgent(prev => ({...prev, phone: e.target.value}))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-area">Assigned Area</Label>
                <Input 
                  id="edit-area" 
                  placeholder="Mumbai - Central" 
                  value={editAgent.area}
                  onChange={(e) => setEditAgent(prev => ({...prev, area: e.target.value}))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select value={editAgent.status} onValueChange={(value: AgentStatus) => setEditAgent(prev => ({...prev, status: value}))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="on_leave">On Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-target">Monthly Target</Label>
              <Input 
                id="edit-target" 
                type="number" 
                placeholder="500000" 
                value={editAgent.collectionTarget || ""}
                onChange={(e) => setEditAgent(prev => ({...prev, collectionTarget: Number(e.target.value)}))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isUpdating}>
              Cancel
            </Button>
            <Button onClick={handleEditAgent} disabled={isUpdating}>
              {isUpdating ? "Updating..." : "Update Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Agent</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove {selectedAgent?.name}? This will unassign all their customers.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
