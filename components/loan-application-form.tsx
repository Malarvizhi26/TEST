"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { submitLoanApplication, LoanApplicationData, createLoan, CreateLoanData, calculateEMI, getCustomers, CustomerResponse, getCurrentUser, getLoanTypes, LoanTypeResponse } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"

interface LoanApplicationFormProps {
  onSuccess?: () => void
}

export function LoanApplicationForm({ onSuccess }: LoanApplicationFormProps = {}) {
  const router = useRouter()
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [customers, setCustomers] = useState<CustomerResponse[]>([])
  const [loanTypes, setLoanTypes] = useState<LoanTypeResponse[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResponse | null>(null)
  const [currentUser, setCurrentUser] = useState<{id: number, name: string} | null>(null)

  const [formData, setFormData] = useState<CreateLoanData>({
    customer_id: 0,
    loan_type_id: 1,
    principal_amount: "",
    tenure: 12,
    due_amount: "",
    interest_percentage: "2.00",
    repayment_mode: "monthly",
    purpose: "",
    created_by: 1,
  })

  useEffect(() => {
    fetchCustomers()
    fetchCurrentUser()
    fetchLoanTypes()
  }, [])

  const fetchCurrentUser = async () => {
    try {
      const result = await getCurrentUser()
      console.log("Current user fetched:", result) // Debug log
      if (result.success && result.data) {
        setCurrentUser(result.data)
        setFormData(prev => ({
          ...prev,
          created_by: result.data.id
        }))
        console.log("Current user set:", result.data) // Debug log
      } else {
        console.error("Failed to fetch current user:", result.error)
      }
    } catch (error) {
      console.error("Error fetching current user:", error)
    }
  }

  const fetchLoanTypes = async () => {
    try {
      const result = await getLoanTypes()
      console.log("Loan types fetched:", result) // Debug log
      if (result.success && result.data) {
        setLoanTypes(result.data)
        console.log("Loan types set:", result.data) // Debug log
      }
    } catch (error) {
      console.error("Error fetching loan types:", error)
    }
  }

  const fetchCustomers = async () => {
    try {
      const result = await getCustomers()
      console.log("Customers fetched:", result) // Debug log
      if (result.success && result.data) {
        setCustomers(result.data)
        console.log("Customers set:", result.data) // Debug log
      }
    } catch (error) {
      console.error("Error fetching customers:", error)
    }
  }

  const handleCustomerSelect = (customerId: string) => {
    console.log("Selected customer ID:", customerId) // Debug log
    
    // Handle fallback customer IDs
    if (customerId.startsWith('customer-')) {
      const index = parseInt(customerId.split('-')[1])
      const customer = customers[index]
      console.log("Found customer by index:", customer) // Debug log
      if (customer) {
        setSelectedCustomer(customer)
        setFormData(prev => ({
          ...prev,
          customer_id: customer.customer_id || 0
        }))
      }
    } else {
      const customer = customers.find(c => c.id?.toString() === customerId)
      console.log("Found customer by ID:", customer) // Debug log
      if (customer) {
        setSelectedCustomer(customer)
        setFormData(prev => ({
          ...prev,
          customer_id: customer.customer_id || 0
        }))
      }
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    const updatedData = {
      ...formData,
      [name]: name === "customer_id" || name === "loan_type_id" || name === "tenure" || name === "created_by" ? Number(value) : value,
    }
    
    // Auto-calculate due_amount when principal_amount, interest_percentage, or tenure changes
    if (name === "principal_amount" || name === "interest_percentage" || name === "tenure") {
      const principal = Number(name === "principal_amount" ? value : updatedData.principal_amount)
      const interest = Number(name === "interest_percentage" ? value : updatedData.interest_percentage)
      const tenure = Number(name === "tenure" ? value : updatedData.tenure)
      
      if (principal > 0 && interest > 0 && tenure > 0) {
        const emi = calculateEMI(principal, interest, tenure)
        updatedData.due_amount = emi.toString()
      }
    }
    
    setFormData(updatedData)
  }

  const handleSelectChange = (name: string, value: string) => {
    const updatedData = {
      ...formData,
      [name]: name === "loan_type_id" ? Number(value) : value
    }
    setFormData(updatedData)
  }

  const validateForm = (): boolean => {
    if (!formData.customer_id) {
      setError("Customer ID is required")
      return false
    }
    if (!formData.loan_type_id) {
      setError("Loan type is required")
      return false
    }
    if (!formData.principal_amount || Number(formData.principal_amount) <= 0) {
      setError("Principal amount must be greater than 0")
      return false
    }
    if (!formData.tenure || formData.tenure <= 0) {
      setError("Tenure must be greater than 0")
      return false
    }
    if (!formData.due_amount || Number(formData.due_amount) <= 0) {
      setError("Due amount must be greater than 0")
      return false
    }
    if (!formData.purpose.trim()) {
      setError("Loan purpose is required")
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError("")
    setSuccess(false)

    // Check if token exists
    const token = localStorage.getItem("token")
    if (!token) {
      setError("Authentication token not found. Please login again.")
      return
    }

    console.log("Token being used:", token) // Debug log

    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    try {
      // Ensure created_by is a number, not an array
      const loanData = {
        ...formData,
        created_by: currentUser?.id || 1
      }
      console.log("Loan data being sent:", loanData) // Debug log
      
      const result = await createLoan(loanData)

      if (result.success) {
        setSuccess(true)
        toast({
          title: "Success",
          description: "Loan created successfully",
          duration: 3000,
        })
        
        // Reset form
        setFormData({
          customer_id: 0,
          loan_type_id: 1,
          principal_amount: "",
          tenure: 12,
          due_amount: "",
          interest_percentage: "2.00",
          repayment_mode: "monthly",
          purpose: "",
          created_by: currentUser?.id || 1,
        })
        setSelectedCustomer(null)
        
        // Call onSuccess callback if provided (for dialog mode), otherwise redirect
        if (onSuccess) {
          setTimeout(() => {
            onSuccess()
          }, 500)
        } else {
          setTimeout(() => {
            router.push('/admin/loan-applications')
          }, 1000)
        }
      } else {
        setError(result.error || "Failed to create loan")
        toast({
          title: "Error",
          description: result.error || "Failed to create loan",
          variant: "destructive",
        })
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "An error occurred"
      setError(errorMsg)
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>Create Loan</CardTitle>
        <CardDescription>Fill in the details to create a new loan</CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4 bg-green-50 text-green-900 border-green-200">
            <AlertDescription>Your application has been submitted successfully. We will review it and get back to you soon.</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Loan Information */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Loan Information</h3>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customer_select">Select Customer *</Label>
                <Select
                  value={selectedCustomer?.id?.toString() || ""}
                  onValueChange={handleCustomerSelect}
                >
                  <SelectTrigger id="customer_select">
                    <SelectValue placeholder="Choose a customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer, index) => {
                      const value = customer.id ? customer.id.toString() : `customer-${index}`
                      return (
                        <SelectItem key={customer.id || index} value={value}>
                          {customer.name} - {customer.customer_code}
                        </SelectItem>
                      )
                    })}
                  </SelectContent>
                </Select>
              </div>

              {selectedCustomer && (
                <div className="p-3 bg-blue-50 rounded border">
                  <h4 className="font-medium text-sm mb-2">Customer Details:</h4>
                  <div className="text-sm space-y-1">
                    <p><span className="font-medium">Name:</span> {selectedCustomer.name}</p>
                    <p><span className="font-medium">Email:</span> {selectedCustomer.email}</p>
                    <p><span className="font-medium">Phone:</span> {selectedCustomer.phone}</p>
                    <p><span className="font-medium">Address:</span> {selectedCustomer.address}, {selectedCustomer.city}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customer_id">Customer ID *</Label>
                <Input
                  id="customer_id"
                  name="customer_id"
                  type="number"
                  placeholder="Auto-filled"
                  value={formData.customer_id || ""}
                  readOnly
                  className="bg-gray-50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loan_type_id">Loan Type *</Label>
                <Select
                  value={formData.loan_type_id?.toString() || ""}
                  onValueChange={(value) => handleSelectChange("loan_type_id", value)}
                >
                  <SelectTrigger id="loan_type_id">
                    <SelectValue placeholder="Select loan type" />
                  </SelectTrigger>
                  <SelectContent>
                    {loanTypes.map((loanType) => (
                      <SelectItem key={loanType.loan_type_id} value={loanType.loan_type_id.toString()}>
                        {loanType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="principal_amount">Principal Amount (₹) *</Label>
                <Input
                  id="principal_amount"
                  name="principal_amount"
                  placeholder="10000.00"
                  value={formData.principal_amount}
                  onChange={handleInputChange}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tenure">Tenure (Months) *</Label>
                <Input
                  id="tenure"
                  name="tenure"
                  type="number"
                  placeholder="12"
                  value={formData.tenure || ""}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="due_amount">Due Amount (₹) *</Label>
                <Input
                  id="due_amount"
                  name="due_amount"
                  placeholder="Auto-calculated"
                  value={formData.due_amount}
                  readOnly
                  className="bg-gray-50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="interest_percentage">Interest Percentage *</Label>
                <Input
                  id="interest_percentage"
                  name="interest_percentage"
                  placeholder="2.00"
                  value={formData.interest_percentage}
                  onChange={handleInputChange}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="repayment_mode">Repayment Mode *</Label>
                <Select
                  value={formData.repayment_mode}
                  onValueChange={(value) => handleSelectChange("repayment_mode", value)}
                >
                  <SelectTrigger id="repayment_mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="created_by">Created By *</Label>
                <Input
                  id="created_by"
                  name="created_by"
                  placeholder="Auto-filled"
                  value={currentUser?.name || "Admin"}
                  readOnly
                  className="bg-gray-50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="purpose">Loan Purpose *</Label>
              <Textarea
                id="purpose"
                name="purpose"
                placeholder="Personal loan"
                value={formData.purpose}
                onChange={handleInputChange}
                rows={3}
              />
            </div>
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? "Creating..." : "Create Loan"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
