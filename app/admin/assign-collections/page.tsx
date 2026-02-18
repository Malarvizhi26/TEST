"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
import { Checkbox } from "@/components/ui/checkbox"
import { IndianRupee, Users, CheckCircle2 } from "lucide-react"

export default function AssignCollectionsPage() {
  const [collections, setCollections] = useState<any[]>([])
  const [agents, setAgents] = useState<any[]>([])
  const [selectedCollections, setSelectedCollections] = useState<string[]>([])
  const [selectedAgent, setSelectedAgent] = useState("")
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [collectionsRes, agentsRes] = await Promise.all([
        fetch("http://127.0.0.1:8000/api/admin/unassigned-collections/", {
          headers: { "Authorization": `Token ${localStorage.getItem("token")}` }
        }),
        fetch("http://127.0.0.1:8000/api/agents/", {
          headers: { "Authorization": `Token ${localStorage.getItem("token")}` }
        })
      ])
      
      const collectionsData = await collectionsRes.json()
      const agentsData = await agentsRes.json()
      
      setCollections(collectionsData)
      setAgents(agentsData)
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSelectCollection = (collectionId: string, checked: boolean) => {
    if (checked) {
      setSelectedCollections([...selectedCollections, collectionId])
    } else {
      setSelectedCollections(selectedCollections.filter(id => id !== collectionId))
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCollections(collections.map(c => c.id))
    } else {
      setSelectedCollections([])
    }
  }

  const handleAssign = async () => {
    if (!selectedAgent || selectedCollections.length === 0) return
    
    try {
      setAssigning(true)
      const response = await fetch("http://127.0.0.1:8000/api/admin/bulk-assign-agent/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Token ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          schedule_ids: selectedCollections,
          agent_id: selectedAgent
        })
      })
      
      if (response.ok) {
        setCollections(collections.filter(c => !selectedCollections.includes(c.id)))
        setSelectedCollections([])
        setSelectedAgent("")
        alert("Collections assigned successfully!")
      } else {
        alert("Failed to assign collections")
      }
    } catch (error) {
      console.error("Error assigning collections:", error)
      alert("Error assigning collections")
    } finally {
      setAssigning(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assign Collections</h1>
        <p className="text-muted-foreground mt-1">Assign unassigned loan collections to agents</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Unassigned Collections</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{collections.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Available Agents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{agents.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Selected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{selectedCollections.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unassigned Collections</CardTitle>
          <CardDescription>Select collections to assign to agents</CardDescription>
        </CardHeader>
        <CardContent>
          {selectedCollections.length > 0 && (
            <div className="flex items-center gap-4 mb-4 p-4 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="text-sm font-medium">Assign to Agent:</span>
              </div>
              <Select value={selectedAgent} onValueChange={setSelectedAgent}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select agent" />
                </SelectTrigger>
                <SelectContent>
                  {agents.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id.toString()}>
                      {agent.name || agent.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                onClick={handleAssign} 
                disabled={!selectedAgent || assigning}
                className="ml-auto"
              >
                {assigning ? "Assigning..." : `Assign ${selectedCollections.length} Collections`}
              </Button>
            </div>
          )}

          {collections.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle2 className="h-16 w-16 mx-auto mb-4 text-green-500" />
              <h3 className="font-medium text-lg mb-2">All Collections Assigned</h3>
              <p className="text-muted-foreground">All loan collections have been assigned to agents.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedCollections.length === collections.length}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Loan ID</TableHead>
                    <TableHead>EMI Amount</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {collections.map((collection) => (
                    <TableRow key={collection.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedCollections.includes(collection.id)}
                          onCheckedChange={(checked) => handleSelectCollection(collection.id, checked as boolean)}
                        />
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{collection.customerName}</div>
                          <div className="text-sm text-muted-foreground">{collection.customerPhone}</div>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">{collection.loanId}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <IndianRupee className="h-4 w-4 mr-1" />
                          {collection.emiAmount.toLocaleString()}
                        </div>
                      </TableCell>
                      <TableCell>{new Date(collection.dueDate).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <Badge variant={collection.status === "overdue" ? "destructive" : "outline"}>
                          {collection.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}