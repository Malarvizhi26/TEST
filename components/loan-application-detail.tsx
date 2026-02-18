"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { getLoanApplicationDetails, updateLoanApplicationStatus, LoanResponseFromAPI } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"

interface LoanApplicationDetailProps {
  applicationId: string
  isAdmin?: boolean
}

export function LoanApplicationDetail({ applicationId, isAdmin = false }: LoanApplicationDetailProps) {
  const { toast } = useToast()
  const [application, setApplication] = useState<LoanResponseFromAPI | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [showApprovalDialog, setShowApprovalDialog] = useState(false)
  const [showRejectionDialog, setShowRejectionDialog] = useState(false)
  const [rejectionReason, setRejectionReason] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [userRole, setUserRole] = useState<string>("")

  useEffect(() => {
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
    fetchApplicationDetails()
  }, [applicationId])

  const fetchApplicationDetails = async () => {
    setIsLoading(true)
    setError("")

    try {
      const result = await getLoanApplicationDetails(applicationId)

      if (result.success && result.data) {
        setApplication(result.data)
      } else {
        setError(result.error || "Failed to fetch application details")
      }
    } catch (err) {
      setError("Error loading application details")
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async () => {
    setIsSubmitting(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/loans/${applicationId}/approve/`, {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Loan approved successfully",
        })
        setShowApprovalDialog(false)
        fetchApplicationDetails()
      } else {
        toast({
          title: "Error",
          description: "Failed to approve loan",
          variant: "destructive",
        })
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "An error occurred",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a rejection reason",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/loans/${applicationId}/reject/`, {
        method: "POST",
        headers: {
          "Authorization": `Token ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rejection_reason: rejectionReason }),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Loan rejected successfully",
        })
        setShowRejectionDialog(false)
        setRejectionReason("")
        fetchApplicationDetails()
      } else {
        toast({
          title: "Error",
          description: "Failed to reject loan",
          variant: "destructive",
        })
      }
    } catch (err) {
      toast({
        title: "Error",
        description: "An error occurred",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "outline", label: "Pending" },
      processing: { variant: "secondary", label: "Processing" },
      approved: { variant: "default", label: "Approved" },
      rejected: { variant: "destructive", label: "Rejected" },
    }

    const config = statusConfig[status] || { variant: "outline", label: status }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  if (!application) {
    return (
      <Alert>
        <AlertDescription>Application not found</AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <CardTitle className="text-2xl">{application.customer.name}</CardTitle>
              <CardDescription>Loan Application #{application.loan_id}</CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              {getStatusBadge(application.loan_status)}
              {application.loan_status === "pending" && (
                <>
                  <Button 
                    size="sm" 
                    onClick={() => setShowApprovalDialog(true)}
                  >
                    Approve
                  </Button>
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={() => setShowRejectionDialog(true)}
                  >
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Customer Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <p className="text-sm text-gray-500">Email</p>
            <p className="font-medium">{application.customer.email || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Phone</p>
            <p className="font-medium">{application.customer.phone}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Address</p>
            <p className="font-medium">{application.customer.address || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">City</p>
            <p className="font-medium">{application.customer.city || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">State</p>
            <p className="font-medium">{application.customer.state || 'N/A'}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">KYC Status</p>
            <p className="font-medium capitalize">{application.customer.kyc_status}</p>
          </div>
        </CardContent>
      </Card>

      {/* Loan Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Loan Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <p className="text-sm text-gray-500">Loan Type</p>
            <p className="font-medium">{application.loan_type.name}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Principal Amount</p>
            <p className="font-medium text-lg">{formatCurrency(parseFloat(application.principal_amount))}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Tenure</p>
            <p className="font-medium">{application.tenure} months</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Interest Rate</p>
            <p className="font-medium">{application.interest_percentage}% per annum</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Repayment Mode</p>
            <p className="font-medium capitalize">{application.repayment_mode}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Due Amount</p>
            <p className="font-medium">{formatCurrency(parseFloat(application.due_amount))}</p>
          </div>
          <div className="col-span-1 sm:col-span-2">
            <p className="text-sm text-gray-500">Purpose</p>
            <p className="font-medium">{application.purpose || 'N/A'}</p>
          </div>
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm text-gray-500">Created On</p>
            <p className="font-medium">{formatDate(application.created_at)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Last Updated</p>
            <p className="font-medium">{formatDate(application.updated_at)}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Created By</p>
            <p className="font-medium">User ID: {application.created_by}</p>
          </div>
        </CardContent>
      </Card>

      {/* Admin Actions */}
      {isAdmin && application.loan_status === "pending" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Admin Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row gap-3">
            <Button onClick={() => setShowApprovalDialog(true)} variant="default" className="w-full sm:w-auto">
              Approve Application
            </Button>
            <Button onClick={() => setShowRejectionDialog(true)} variant="destructive" className="w-full sm:w-auto">
              Reject Application
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Application</DialogTitle>
            <DialogDescription>Are you sure you want to approve this application?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowApprovalDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isSubmitting}>
              {isSubmitting ? "Approving..." : "Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>Please provide a reason for rejection</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rejection_reason">Rejection Reason *</Label>
              <Textarea
                id="rejection_reason"
                placeholder="Enter the reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectionDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleReject} disabled={isSubmitting || !rejectionReason.trim()} variant="destructive">
              {isSubmitting ? "Rejecting..." : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
