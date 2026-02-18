/**
 * API Client Service - Complete implementation with SSR support
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"

// Helper functions
function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem("token")
}

function createAuthHeaders(): Record<string, string> {
  const token = getAuthToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  
  if (token) {
    headers["Authorization"] = `Token ${token}`
  }
  
  return headers
}

function checkSSR(): boolean {
  return typeof window === 'undefined'
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// ========== AUTHENTICATION ==========
export async function login(email: string, password: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const data = await response.json()
    return { ok: response.ok, data }
  } catch (error) {
    console.error("Login error:", error)
    throw error
  }
}

export async function signup(userData: {
  username: string
  email: string
  password: string
  role: string
}) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/signup/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    })
    const data = await response.json()
    return { ok: response.ok, data }
  } catch (error) {
    console.error("Signup error:", error)
    throw error
  }
}

export async function logout(): Promise<ApiResponse<void>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/auth/logout/`, {
      method: "POST",
      headers: createAuthHeaders(),
    })
    // Clear local storage regardless of response
    if (typeof window !== 'undefined') {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      localStorage.removeItem("isAuthenticated")
      localStorage.removeItem("tokenTimestamp")
    }
    return { success: true }
  } catch (error) {
    // Clear anyway if API is unreachable
    if (typeof window !== 'undefined') {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      localStorage.removeItem("isAuthenticated")
      localStorage.removeItem("tokenTimestamp")
    }
    return { success: true }
  }
}

export async function changePassword(oldPassword: string, newPassword: string): Promise<ApiResponse<{ token: string }>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/auth/change-password/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
    })
    const data = await response.json()
    if (!response.ok) {
      return { success: false, error: data.error || "Failed to change password" }
    }
    // Update token in storage if new one is returned
    if (data.token && typeof window !== 'undefined') {
      localStorage.setItem("token", data.token)
    }
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Failed to change password" }
  }
}

export async function requestPasswordReset(email: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/password-reset/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    })
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Failed to send reset email" }
  }
}

export async function confirmPasswordReset(token: string, newPassword: string): Promise<ApiResponse<{ message: string }>> {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/password-reset/confirm/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, new_password: newPassword }),
    })
    const data = await response.json()
    if (!response.ok) {
      return { success: false, error: data.error || "Failed to reset password" }
    }
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Failed to reset password" }
  }
}

// ========== DASHBOARD ==========
export interface KPIData {
  totalActiveLoanss: number
  totalCustomers: number
  collectionsToday: number
  disbursementsToday: number
  netCashFlow: number
  overdueAmount: number
  activeLoansTrend: string
  customersTrend: string
  collectionsTrend: string
  disbursementsTrend: string
  netCashFlowTrend: string
  overdueAmountTrend: string
}

export async function getAdminKPIs(): Promise<ApiResponse<KPIData>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/admin/dashboard/kpis/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })
    
    if (!response.ok) {
      return { success: false, error: `Failed to fetch KPIs: ${response.statusText}` }
    }
    
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Failed to fetch KPIs" }
  }
}

// ========== CUSTOMERS ==========
export interface Customer {
  customer_id: number
  customer_code: string
  full_name: string
  nickname?: string
  phone: string
  email: string
  address: string
  aadhar_number?: string
  documents_url?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface CreateCustomerData {
  customer_code: string
  name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
  aadhar_no: string
  pan_no: string
  status: "active" | "inactive" | "blocked"
  kyc_status: "verified" | "pending" | "rejected"
}

export interface CustomerResponse {
  id: number
  customer_id: number
  customer_code: string
  name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  pincode: string
  aadhar_no: string
  pan_no: string
  status: "active" | "inactive" | "blocked"
  kyc_status: "verified" | "pending" | "rejected"
  created_at: string
  updated_at: string
}

export async function getCustomers(filters?: {
  status?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<CustomerResponse[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    let url = `${API_BASE_URL}/customers/`
    if (filters) {
      const params = new URLSearchParams()
      if (filters.status) params.append("status", filters.status)
      if (filters.limit) params.append("limit", filters.limit.toString())
      if (filters.offset) params.append("offset", filters.offset.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch customers: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function searchCustomers(query: string): Promise<ApiResponse<CustomerResponse[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/customers/search/?q=${encodeURIComponent(query)}`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to search customers: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function createCustomer(customerData: CreateCustomerData): Promise<ApiResponse<CustomerResponse>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/customers/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(customerData),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return { success: false, error: errorData.detail || `Failed to create customer: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Customer created successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getCustomerDetails(customerId: string | number): Promise<ApiResponse<CustomerResponse>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/customers/${customerId}/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch customer details: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== LOANS ==========
export interface LoanType {
  loan_type_id: number
  name: string
  description: string
}

export interface LoanTypeResponse {
  loan_type_id: number
  name: string
  description: string
}

export interface Loan {
  loan_id: number
  application_no: string
  customer: Customer | number
  customer_id: number
  customer_name: string
  customer_phone: string
  loan_type: LoanType | string
  loan_type_id: number
  principal_amount: string | number
  amount: string | number
  total_due_count: number
  tenure: number
  due_amount: string | number
  interest_percentage: string | number
  interest_rate: string | number
  repayment_mode: string
  loan_status: "active" | "pending" | "overdue" | "closed" | "completed" | "approved" | "rejected"
  purpose: string
  created_by: number
  applied_date: string
  created_at: string
  updated_at: string
}

export interface LoanResponseFromAPI {
  loan_id: number
  application_no: string | null
  customer: {
    customer_id: number
    customer_code: string
    name: string
    nickname: string
    email: string
    phone: string
    address: string
    city: string
    state: string
    pincode: string
    aadhar_no: string
    pan_no: string
    status: string
    kyc_status: string
    documents_url: string | null
    joined_date: string
    created_at: string
    updated_at: string
  }
  customer_name: string | null
  customer_phone: string | null
  loan_type: {
    loan_type_id: number
    name: string
    description: string
  }
  principal_amount: string
  tenure: number
  due_amount: string
  interest_percentage: string
  repayment_mode: string
  loan_status: string
  purpose: string
  created_by: number
  created_at: string
  updated_at: string
}

export interface CreateLoanData {
  customer_id: number
  loan_type_id: number
  principal_amount: string
  tenure: number
  due_amount: string
  interest_percentage: string
  repayment_mode: string
  purpose: string
  created_by: number
}

export async function getLoanTypes(): Promise<ApiResponse<LoanTypeResponse[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loan-types/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan types: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T
}

export async function getAllLoans(filters?: {
  loan_status?: string
  loan_type?: string
  page?: number
  page_size?: number
  search?: string
  ordering?: string
}): Promise<ApiResponse<PaginatedResponse<LoanResponseFromAPI[]>>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    let url = `${API_BASE_URL}/loans/`
    if (filters) {
      const params = new URLSearchParams()
      if (filters.loan_status) params.append("loan_status", filters.loan_status)
      if (filters.loan_type) params.append("loan_type", filters.loan_type)
      if (filters.page) params.append("page", filters.page.toString())
      if (filters.page_size) params.append("page_size", filters.page_size.toString())
      if (filters.search) params.append("search", filters.search)
      if (filters.ordering) params.append("ordering", filters.ordering)
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loans: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Failed to fetch loans" }
  }
}

export async function getRecentLoans(limit: number = 5): Promise<ApiResponse<LoanResponseFromAPI[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/?page_size=${limit}`, {
      method: "GET",
      headers: createAuthHeaders(),
    })
    
    if (!response.ok) {
      return { success: false, error: `Failed to fetch loans: ${response.statusText}` }
    }
    
    const data = await response.json()
    // Extract results from paginated response
    return { success: true, data: data.results || data }
  } catch (error) {
    return { success: false, error: "Failed to fetch loans" }
  }
}

export async function getLoanDetails(loanId: string | number): Promise<ApiResponse<LoanResponseFromAPI>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/details/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan details: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function createLoan(loanData: CreateLoanData): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(loanData),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return { success: false, error: errorData.detail || `Failed to create loan: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Loan created successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function approveLoan(loanId: string | number): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/approve/`, {
      method: "POST",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to approve loan: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, message: data.message || "Loan approved successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function rejectLoan(loanId: string | number): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/reject/`, {
      method: "POST",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to reject loan: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, message: data.message || "Loan rejected successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== LOAN APPLICATIONS ==========
export interface LoanApplicationData {
  applicant_name: string
  email: string
  phone: string
  loan_amount: number
  tenure_months: number
  purpose: string
  monthly_income: number
  employment_status: string
  company_name?: string
  designation?: string
  documents?: string[]
}

export interface LoanApplicationResponse {
  id: string
  applicant_name: string
  email: string
  phone: string
  loan_amount: number
  tenure_months: number
  purpose: string
  monthly_income: number
  employment_status: string
  company_name?: string
  designation?: string
  status: "pending" | "approved" | "rejected" | "processing"
  created_at: string
  updated_at: string
  approved_by?: string
  approval_date?: string
  rejection_reason?: string
}

export async function getLoanApplications(filters?: {
  status?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<LoanApplicationResponse[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    let url = `${API_BASE_URL}/loans/`
    if (filters) {
      const params = new URLSearchParams()
      if (filters.status) params.append("status", filters.status)
      if (filters.limit) params.append("limit", filters.limit.toString())
      if (filters.offset) params.append("offset", filters.offset.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan applications: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getLoanApplicationDetails(applicationId: string): Promise<ApiResponse<LoanResponseFromAPI>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/${applicationId}/details/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch application details: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.loan || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== COLLECTIONS ==========
export interface Collection {
  id: string
  loanId: string
  customerName: string
  customerPhone: string
  emiAmount: number
  dueDate: string
  status: "pending" | "collected" | "partial" | "not_available"
  agentName?: string
  paidAmount?: number
  paidDate?: string
  paymentMode?: string
}

export async function getTodaysCollections(): Promise<ApiResponse<Collection[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agent/collections/today/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch today's collections: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function updateCollectionStatus(collectionId: string, status: string, paidAmount?: number, paymentMode?: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agent/collections/${collectionId}/update-status/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ 
        status,
        paid_amount: paidAmount,
        payment_mode: paymentMode
      }),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to update collection status: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Collection status updated successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== EMI COLLECTIONS ==========
export interface EMICollection {
  id: string
  loanId: string
  customerName: string
  customerPhone: string
  emiNumber: number
  totalEmis: number
  emiAmount: number
  dueDate: string
  paidDate: string | null
  paidAmount: number
  status: "paid" | "pending" | "overdue" | "partial"
  agentName: string
  paymentMode: string | null
}

export interface LoanSchedule {
  id: string
  installmentNumber: number
  dueDate: string
  dueAmount: number
  principalAmount: number
  interestAmount: number
  outstandingBalance: number
  paymentStatus: string
  paidAmount: number | null
  paidDate: string | null
}

export async function getLoanSchedulesByLoanId(loanId: string): Promise<ApiResponse<LoanSchedule[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loan-schedules/${loanId}/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan schedules: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export interface PaymentHistoryItem {
  id: number
  loan_id: number
  schedule_id: number
  amount_paid: string
  payment_date: string
  payment_method: string
  transaction_id: string
  collected_by: number | null
  status: string
  notes: string
}

export async function getLoanPaymentHistory(loanId: string): Promise<ApiResponse<PaymentHistoryItem[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/repayments/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch payment history: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getEMICollections(filters?: {
  loan_id?: string
  status?: string
  agent_id?: string
  due_date_from?: string
  due_date_to?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<EMICollection[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    let url = `${API_BASE_URL}/emi-collections/`
    if (filters) {
      const params = new URLSearchParams()
      if (filters.loan_id) params.append("loan_id", filters.loan_id)
      if (filters.status) params.append("status", filters.status)
      if (filters.agent_id) params.append("assigned_to", filters.agent_id)
      if (filters.due_date_from) params.append("due_date_from", filters.due_date_from)
      if (filters.due_date_to) params.append("due_date_to", filters.due_date_to)
      if (filters.limit) params.append("limit", filters.limit.toString())
      if (filters.offset) params.append("offset", filters.offset.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch EMI collections: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function collectEMIPayment(collectionId: string, paidAmount: number, paymentMode: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    console.log('API: Collecting EMI payment', { collectionId, paidAmount, paymentMode })
    
    const response = await fetch(`${API_BASE_URL}/emi-collections/collect/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({
        schedule_id: collectionId,
        paid_amount: paidAmount,
        payment_method: paymentMode,
      }),
    })

    console.log('API: Response status', response.status)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('API: Error response', errorText)
      return { success: false, error: `Failed to collect payment: ${response.statusText}` }
    }

    const data = await response.json()
    console.log('API: Success response', data)
    return { success: true, message: data.message || "Payment collected successfully" }
  } catch (error) {
    console.error('API: Exception', error)
    return { success: false, error: "Network error" }
  }
}

export async function getAgentsForCollections(): Promise<ApiResponse<{id: string, name: string}[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agents/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch agents: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.map((agent: any) => ({ id: agent.id.toString(), name: agent.username || agent.email })) }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function assignAgentToCollection(collectionId: string, agentId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/emi-collections/assign-agent/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ 
        schedule_id: collectionId,
        agent_id: agentId 
      }),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to assign agent: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, message: data.message || "Agent assigned successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function bulkAssignAgentToCollections(collectionIds: string[], agentId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/emi-collections/bulk-assign-agent/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ 
        schedule_ids: collectionIds,
        agent_id: agentId 
      }),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to assign agent: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, message: data.message || `Agent assigned to ${collectionIds.length} collections successfully` }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== REPAYMENTS ==========
export interface Repayment {
  id: number
  loan_id: number
  schedule_id: number
  amount_paid: string
  payment_date: string
  payment_method: "cash" | "bank_transfer" | "cheque" | "online" | "upi" | "unknown"
  transaction_id?: string
  collected_by: number | null
  status: "paid" | "pending" | "failed" | "completed"
  notes?: string
  created_at: string
  updated_at: string
}

export interface RepaymentWithDetails extends Repayment {
  customer_name: string
  customer_phone: string
  loan_amount: string
  emi_amount: string
  installment_number: number
  due_date: string
}

export async function getRepayments(
  filters?: {
    loan_id?: number
    status?: string
    payment_method?: string
    date_from?: string
    date_to?: string
    limit?: number
    offset?: number
  }
): Promise<ApiResponse<RepaymentWithDetails[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    let url = `${API_BASE_URL}/repayments/`

    if (filters) {
      const params = new URLSearchParams()
      if (filters.loan_id) params.append("loan_id", filters.loan_id.toString())
      if (filters.status) params.append("status", filters.status)
      if (filters.payment_method) params.append("payment_method", filters.payment_method)
      if (filters.date_from) params.append("date_from", filters.date_from)
      if (filters.date_to) params.append("date_to", filters.date_to)
      if (filters.limit) params.append("limit", filters.limit.toString())
      if (filters.offset) params.append("offset", filters.offset.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch repayments: ${response.statusText}`,
      }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    console.error("Error fetching repayments:", error)
    return { success: false, error: "Network error" }
  }
}

export async function recordRepayment(
  repaymentData: {
    loan_id: number
    schedule_id: number
    amount_paid: string
    payment_method: "cash" | "bank_transfer" | "cheque" | "online" | "upi"
    transaction_id?: string
    notes?: string
  }
): Promise<ApiResponse<Repayment>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/repayments/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(repaymentData),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return {
        success: false,
        error: errorData.detail || `Failed to record repayment: ${response.statusText}`,
      }
    }

    const data = await response.json()
    return { success: true, data, message: "Repayment recorded successfully" }
  } catch (error) {
    console.error("Error recording repayment:", error)
    return { success: false, error: "Network error" }
  }
}

export async function updateRepayment(
  repaymentId: number,
  updateData: {
    amount_paid?: string
    payment_method?: "cash" | "bank_transfer" | "cheque" | "online" | "upi"
    transaction_id?: string
    status?: "paid" | "pending" | "failed" | "completed"
    notes?: string
  }
): Promise<ApiResponse<Repayment>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/repayments/${repaymentId}/`, {
      method: "PATCH",
      headers: createAuthHeaders(),
      body: JSON.stringify(updateData),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return {
        success: false,
        error: errorData.detail || `Failed to update repayment: ${response.statusText}`,
      }
    }

    const data = await response.json()
    return { success: true, data, message: "Repayment updated successfully" }
  } catch (error) {
    console.error("Error updating repayment:", error)
    return { success: false, error: "Network error" }
  }
}

export async function getLoanRepayments(
  loanId: string | number
): Promise<ApiResponse<RepaymentWithDetails[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/repayments/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch loan repayments: ${response.statusText}`,
      }
    }

    const data = await response.json()
    return { success: true, data: data.results || data }
  } catch (error) {
    console.error("Error fetching loan repayments:", error)
    return { success: false, error: "Network error" }
  }
}

export interface RepaymentStats {
  total_repayments: number
  total_amount_collected: string
  average_payment_amount: string
  on_time_payments: number
  late_payments: number
  failed_payments: number
  collection_rate: number
  monthly_trend: Array<{
    month: string
    amount: string
    count: number
  }>
  payment_method_breakdown: Array<{
    method: string
    count: number
    amount: string
    percentage: number
  }>
  top_collectors: Array<{
    collector_name: string
    total_collected: string
    collection_count: number
  }>
}

export async function getRepaymentStats(
  filters?: {
    loan_id?: number
    date_from?: string
    date_to?: string
    collected_by?: number
  }
): Promise<ApiResponse<RepaymentStats>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    let url = `${API_BASE_URL}/repayments/stats/`

    if (filters) {
      const params = new URLSearchParams()
      if (filters.loan_id) params.append("loan_id", filters.loan_id.toString())
      if (filters.date_from) params.append("date_from", filters.date_from)
      if (filters.date_to) params.append("date_to", filters.date_to)
      if (filters.collected_by) params.append("collected_by", filters.collected_by.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch repayment stats: ${response.statusText}`,
      }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    console.error("Error fetching repayment stats:", error)
    return { success: false, error: "Network error" }
  }
}

// ========== UTILITY FUNCTIONS ==========
export function calculateEMI(principal: number, interestRate: number, tenure: number): number {
  const monthlyRate = interestRate / 100 / 12
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / 
              (Math.pow(1 + monthlyRate, tenure) - 1)
  return Math.round(emi * 100) / 100
}

export function getAuthHeaders() {
  return createAuthHeaders()
}

export async function authenticatedFetch(url: string, options: RequestInit = {}) {
  const headers = {
    ...createAuthHeaders(),
    ...options.headers,
  }

  return fetch(url, {
    ...options,
    headers,
  })
}

export function handleApiError(error: any): string {
  if (error.response?.data?.error) {
    return error.response.data.error
  }
  return error.message || "An error occurred"
}

export async function getCurrentUser(): Promise<ApiResponse<{id: number, name: string, email: string}>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/auth/profile/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch user info: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== DASHBOARD ANALYTICS ==========
export interface MonthlyData {
  month: string
  disbursed: number
  collected: number
  target: number
}

export interface LoanTypeData {
  name: string
  value: number
  amount: number
}

export interface AgentPerformanceData {
  name: string
  target: number
  achieved: number
  customers: number
  efficiency: number
}

export interface NPAReportData {
  loanId: string
  customer: string
  outstanding: number
  daysOverdue: number
  status: string
}

export interface CollectionChartData {
  month: string
  collected: number
  target: number
}

export interface LoanChartData {
  month: string
  loans: number
  amount: number
}

export async function getLoanChartData(): Promise<ApiResponse<LoanChartData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/admin/loans/chart-data/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan chart data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getCollectionChartData(): Promise<ApiResponse<CollectionChartData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/admin/collections/chart-data/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch collection chart data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getMonthlyData(): Promise<ApiResponse<MonthlyData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/dashboard/monthly-data/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch monthly data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getLoanTypesData(): Promise<ApiResponse<LoanTypeData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/dashboard/loan-types/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch loan types data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getAgentPerformanceData(): Promise<ApiResponse<AgentPerformanceData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/dashboard/agent-performance/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch agent performance data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== AGENTS ==========
export type AgentStatus = "active" | "inactive" | "on_leave"

export interface AgentKPIData {
  totalTarget: number
  totalCollected: number
  todaysTarget: number
  todaysCollected: number
  pendingCollections: number
  completionRate: number
  efficiency: number
  rank: number
  collectionsCompleted: number
  totalCollectionsNeeded: number
  pendingVisits: number
  monthlyCollection: number
  monthlyCollectionTrend: string
}

export interface Agent {
  id: string
  agentId: string
  name: string
  email: string
  phone: string
  area: string
  status: AgentStatus
  assignedCustomers: number
  collectionTarget: number
  collectionAchieved: number
  joinedDate: string
  lastActive: string
}

export async function getAgentKPIs(): Promise<ApiResponse<AgentKPIData>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agent/dashboard/kpis/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch agent KPIs: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getRecentPayments(): Promise<ApiResponse<any[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agent/payments/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch recent payments: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getCollectionProgress(): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agent/collections/progress/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch collection progress: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getAgents(filters?: {
  status?: string
  area?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<Agent[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agents/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch agents: ${response.statusText}` }
    }

    const data = await response.json()
    const transformedData = data.map((agent: any) => ({
      id: agent.id.toString(),
      agentId: agent.agent_id || agent.id.toString(),
      name: agent.username || agent.email,
      email: agent.email,
      phone: agent.phone || "",
      area: agent.area || "",
      status: agent.agent_status || "active",
      assignedCustomers: 0,
      collectionTarget: agent.collection_target || 0,
      collectionAchieved: 0,
      joinedDate: agent.date_joined || new Date().toISOString(),
      lastActive: agent.last_active || new Date().toISOString()
    }))
    return { success: true, data: transformedData }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function createAgent(agentData: {
  name: string
  email: string
  phone: string
  area: string
  collectionTarget: number
}): Promise<ApiResponse<Agent>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agents/create/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(agentData),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to create agent: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Agent created successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function updateAgent(agentId: string, updateData: {
  name?: string
  phone?: string
  area?: string
  status?: AgentStatus
  collectionTarget?: number
}): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agents/${agentId}/`, {
      method: "PATCH",
      headers: createAuthHeaders(),
      body: JSON.stringify(updateData),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to update agent: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Agent updated successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getAgentPerformance(agentId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/agents/${agentId}/performance/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch agent performance: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getNPAReportData(): Promise<ApiResponse<NPAReportData[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/dashboard/npa-report/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch NPA report data: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data: data.data || data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== DISBURSEMENTS ==========
export type DisbursementStatus = "pending" | "processing" | "completed" | "failed"

export interface Disbursement {
  id: string
  transactionId: string
  loanId: string
  customerName: string
  customerAccount: string
  bankName: string
  amount: number
  disbursementDate: string
  status: DisbursementStatus
  method: string
  referenceNumber: string
  processedBy: string
  remarks: string
}

export async function getDisbursements(filters?: {
  loan_id?: string
  status?: string
  date_from?: string
  date_to?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<Disbursement[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    let url = `${API_BASE_URL}/disbursements/`
    if (filters) {
      const params = new URLSearchParams()
      if (filters.loan_id) params.append("loan_id", filters.loan_id)
      if (filters.status) params.append("status", filters.status)
      if (filters.date_from) params.append("date_from", filters.date_from)
      if (filters.date_to) params.append("date_to", filters.date_to)
      if (filters.limit) params.append("limit", filters.limit.toString())
      if (filters.offset) params.append("offset", filters.offset.toString())
      if (params.toString()) url += `?${params.toString()}`
    }

    const response = await fetch(url, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch disbursements: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function createDisbursement(disbursementData: {
  loanId: string
  amount: number
  customerAccount: string
  bankName: string
  method: string
  referenceNumber: string
  remarks: string
}): Promise<ApiResponse<Disbursement>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/disbursements/create/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(disbursementData),
    })

    if (!response.ok) {
      const errorData = await response.json()
      return { success: false, error: errorData.error || `Failed to create disbursement: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Disbursement created successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function updateDisbursement(disbursementId: string, updateData: {
  status?: DisbursementStatus
  method?: string
  referenceNumber?: string
  remarks?: string
}): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/disbursements/${disbursementId}/`, {
      method: "PATCH",
      headers: createAuthHeaders(),
      body: JSON.stringify(updateData),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to update disbursement: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Disbursement updated successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== RBAC MANAGEMENT ==========
export interface Permission {
  permission_id: string
  name: string
  description: string
  module: string
}

export interface Role {
  id: string
  name: string
  description: string
  permissions: Permission[]
  is_system: boolean
  user_count: number
  created_at: string
}

export interface RBACUser {
  id: string
  username: string
  name: string
  email: string
  role: string
  status: string
  is_active: boolean
  date_joined: string
}

export async function getPermissions(): Promise<ApiResponse<Permission[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/rbac/permissions/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch permissions: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getRoles(): Promise<ApiResponse<Role[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/rbac/roles/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch roles: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getRBACUsers(): Promise<ApiResponse<RBACUser[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/rbac/users/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch users: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function createRole(roleData: {
  name: string
  description: string
  permissions: string[]
}): Promise<ApiResponse<Role>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/rbac/roles/create/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(roleData),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to create role: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Role created successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function updateUserRole(userId: string, roleId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/rbac/users/${userId}/role/`, {
      method: "PATCH",
      headers: createAuthHeaders(),
      body: JSON.stringify({ role_id: roleId }),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to update user role: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "User role updated successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== NOTIFICATIONS ==========
export type NotificationType = "success" | "warning" | "info" | "error"

export interface Notification {
  id: string
  title: string
  message: string
  type: NotificationType
  category: string
  is_read: boolean
  created_at: string
}

export async function getNotifications(): Promise<ApiResponse<Notification[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/notifications/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch notifications: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}/read/`, {
      method: "PATCH",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to mark notification as read: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Notification marked as read" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function markAllNotificationsAsRead(): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/notifications/mark-all-read/`, {
      method: "POST",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to mark all notifications as read: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "All notifications marked as read" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function deleteNotification(notificationId: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}/delete/`, {
      method: "DELETE",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to delete notification: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Notification deleted successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== SETTINGS ==========
export interface SystemSettings {
  company_name: string
  company_email: string
  company_phone: string
  company_address: string
  email_notifications: boolean
  sms_notifications: boolean
  push_notifications: boolean
  loan_alerts: boolean
  payment_reminders: boolean
  overdue_alerts: boolean
  default_interest_rate: number
  max_loan_amount: number
  min_loan_amount: number
  processing_fee: number
  late_fee: number
  grace_period: number
  two_factor_auth: boolean
  session_timeout: number
  password_expiry: number
}

export async function getSettings(): Promise<ApiResponse<SystemSettings>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/settings/`, {
      method: "GET",
      headers: createAuthHeaders(),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to fetch settings: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function updateSettings(settings: Partial<SystemSettings>): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    
    const response = await fetch(`${API_BASE_URL}/settings/update/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify(settings),
    })

    if (!response.ok) {
      return { success: false, error: `Failed to update settings: ${response.statusText}` }
    }

    const data = await response.json()
    return { success: true, data, message: "Settings updated successfully" }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

// ========== STAFF PORTAL API ==========

export interface StaffDashboardData {
  totalAgents: number
  activeAgents: number
  todaysCollection: number
  collectionTrend: number
  teamTarget: number
  dailyTeamTarget: number
  pendingAmount: number
  pendingCount: number
  overdueCount: number
  weeklyData: { day: string; date: string; amount: number }[]
  agentPerformance: {
    id: number
    name: string
    area: string
    status: string
    todaysCollection: number
    dailyTarget: number
    progress: number
    assignedCount: number
    completedCount: number
  }[]
  recentActivities: {
    id: number
    type: string
    message: string
    agent: string
    time: string
    amount: number
    mode: string
  }[]
}

export interface StaffCollection {
  id: number
  transactionId: string
  customerName: string
  customerId: number
  loanId: number
  applicationNo: string
  amount: number
  paymentMode: string
  agentName: string
  agentId: number
  paymentDate: string
  paymentTime: string
  status: "pending" | "verified" | "rejected"
  installmentNo: number
  notes: string
}

export interface StaffAgent {
  id: number
  name: string
  email: string
  phone: string
  area: string
  status: string
  collectionTarget: number
  totalAssigned: number
  completed: number
  pending: number
  assignedCustomerIds: number[]
  todaysCollection: number
  monthlyCollection: number
}

export interface UnassignedCustomer {
  customerId: number
  name: string
  phone: string
  address: string
  city: string
  loans: { loanId: number; applicationNo: string }[]
}

export interface StaffReportData {
  totalCollected: number
  totalCount: number
  teamTarget: number
  achievement: number
  paymentModes: { mode: string; amount: number; count: number }[]
  dailyTrend: { date: string; day: string; amount: number; count: number }[]
  agentData: {
    id: number
    name: string
    area: string
    totalCollected: number
    count: number
    target: number
    achievement: number
  }[]
  areaData: { area: string; totalCollected: number; count: number; agents: number }[]
}

export interface StaffPerformanceData {
  totalAgents: number
  activeAgents: number
  teamTarget: number
  monthlyCollected: number
  teamAchievement: number
  leaderboard: {
    id: number
    name: string
    area: string
    status: string
    target: number
    collected: number
    achievement: number
    totalAssigned: number
    completed: number
    overdue: number
    collectionCount: number
    customersServed: number
    rank: number
  }[]
  weeklyTrend: { week: string; startDate: string; endDate: string; amount: number }[]
}

export async function getStaffDashboardKPIs(): Promise<ApiResponse<StaffDashboardData>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/dashboard/kpis/`, {
      headers: createAuthHeaders(),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getStaffCollections(params?: {
  status?: string
  date?: string
  search?: string
}): Promise<ApiResponse<StaffCollection[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const searchParams = new URLSearchParams()
    if (params?.status) searchParams.set("status", params.status)
    if (params?.date) searchParams.set("date", params.date)
    if (params?.search) searchParams.set("search", params.search)
    const url = `${API_BASE_URL}/staff/collections/?${searchParams.toString()}`
    const response = await fetch(url, { headers: createAuthHeaders() })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function verifyStaffCollection(paymentId: number, notes?: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/collections/verify/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ paymentId, notes }),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function rejectStaffCollection(paymentId: number, reason: string, notes?: string): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/collections/reject/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ paymentId, reason, notes }),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getStaffAgents(): Promise<ApiResponse<StaffAgent[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/agents/`, {
      headers: createAuthHeaders(),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getUnassignedCustomers(): Promise<ApiResponse<UnassignedCustomer[]>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/agents/unassigned-customers/`, {
      headers: createAuthHeaders(),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function assignCustomersToAgent(agentId: number, customerIds: number[]): Promise<ApiResponse<any>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/agents/assign-customers/`, {
      method: "POST",
      headers: createAuthHeaders(),
      body: JSON.stringify({ agentId, customerIds }),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getStaffCollectionReports(period?: string): Promise<ApiResponse<StaffReportData>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const url = `${API_BASE_URL}/staff/reports/${period ? `?period=${period}` : ""}`
    const response = await fetch(url, { headers: createAuthHeaders() })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}

export async function getStaffTeamPerformance(): Promise<ApiResponse<StaffPerformanceData>> {
  try {
    if (checkSSR()) return { success: false, error: "Not available during SSR" }
    const response = await fetch(`${API_BASE_URL}/staff/performance/`, {
      headers: createAuthHeaders(),
    })
    if (!response.ok) return { success: false, error: response.statusText }
    const data = await response.json()
    return { success: true, data }
  } catch (error) {
    return { success: false, error: "Network error" }
  }
}