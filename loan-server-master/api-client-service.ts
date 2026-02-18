/**
 * API Client Service
 * Handles all backend API calls for the loan management system
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// ========== AUTHENTICATION ==========

/**
 * Login with email and password
 * Stores token in localStorage for subsequent requests
 */
export async function login(email: string, password: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    })
    const data = await response.json()
    
    // Store token in localStorage if login successful
    if (data.token) {
      localStorage.setItem("token", data.token)
      localStorage.setItem("user", JSON.stringify(data.user))
    }
    
    return { ok: response.ok, data }
  } catch (error) {
    console.error("Login error:", error)
    throw error
  }
}

/**
 * Logout - Clear stored token
 */
export async function logout() {
  localStorage.removeItem("token")
  localStorage.removeItem("user")
  return { success: true }
}

// ========== HELPER FUNCTIONS ==========

/**
 * Get authorization headers with token
 */
function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem("token")
  return {
    "Content-Type": "application/json",
    ...(token && { "Authorization": `Token ${token}` }), // Token auth format
  }
}

/**
 * Make authenticated API call
 */
async function apiCall<T>(
  endpoint: string,
  method: string = "GET",
  body?: any
): Promise<ApiResponse<T>> {
  try {
    const options: RequestInit = {
      method,
      headers: getAuthHeaders(),
    }
    
    if (body) {
      options.body = JSON.stringify(body)
    }
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options)
    
    // Handle 401 - Token invalid/expired
    if (response.status === 401) {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      window.location.href = "/login" // Redirect to login
      return { success: false, error: "Session expired. Please login again." }
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error)
    return { success: false, error: "Network error" }
  }
}

// ========== DASHBOARD - ADMIN ==========

export interface KPIData {
  totalActiveLoanss: number
  totalCustomers: number
  collectionsToday: number
  overdueAmount: number
  activeLoansTrend: string
  customersTrend: string
  collectionsTrend: string
  overdueAmountTrend: string
}

export async function getAdminKPIs(): Promise<ApiResponse<KPIData>> {
  return apiCall<KPIData>("/admin/dashboard/kpis/", "GET")
}

export interface RecentLoan {
  id: string
  customer: string
  amount: number
  status: "active" | "pending" | "overdue" | "closed"
  date: string
  type: string
}

export async function getRecentLoans(limit: number = 5): Promise<ApiResponse<RecentLoan[]>> {
  return apiCall<RecentLoan[]>(`/admin/loans/?limit=${limit}`, "GET")
}

export interface LoanChartData {
  month: string
  active: number
  pending: number
  closed: number
}

export async function getLoanChartData(): Promise<ApiResponse<LoanChartData[]>> {
  return apiCall<LoanChartData[]>("/admin/loans/chart-data/", "GET")
}

export interface CollectionChartData {
  month: string
  collected: number
  target: number
  overdue: number
}

export async function getCollectionChartData(): Promise<ApiResponse<CollectionChartData[]>> {
  return apiCall<CollectionChartData[]>("/admin/collections/chart-data/", "GET")
}

// ========== DASHBOARD - COLLECTION AGENT ==========

export interface AgentKPIData {
  todaysTarget: number
  todaysCollected: number
  collectionsCompleted: number
  totalCollectionsNeeded: number
  pendingVisits: number
  monthlyCollection: number
  monthlyCollectionTrend: string
}

export async function getAgentKPIs(): Promise<ApiResponse<AgentKPIData>> {
  return apiCall<AgentKPIData>("/agent/dashboard/kpis/", "GET")
}

export interface Collection {
  id: string
  customerName: string
  loanId: string
  emiAmount: number
  address: string
  phone: string
  status: "pending" | "collected" | "partial" | "not_available"
  dueDate: string
}

export async function getTodaysCollections(): Promise<ApiResponse<Collection[]>> {
  return apiCall<Collection[]>("/agent/collections/today/", "GET")
}

export async function updateCollectionStatus(
  collectionId: string,
  status: string,
  amountCollected?: number
): Promise<ApiResponse<any>> {
  return apiCall(
    `/agent/collections/${collectionId}/update-status/`,
    "POST",
    {
      status,
      ...(amountCollected && { amount_collected: amountCollected }),
    }
  )
}

export interface Payment {
  id: string
  customerName: string
  amount: number
  date: string
  loanId: string
  status: string
}

export async function getRecentPayments(limit: number = 10): Promise<ApiResponse<Payment[]>> {
  return apiCall<Payment[]>(`/agent/payments/?limit=${limit}`, "GET")
}

export interface CollectionProgress {
  percentage: number
  collected: number
  target: number
  remaining: number
}

export async function getCollectionProgress(): Promise<ApiResponse<CollectionProgress>> {
  return apiCall<CollectionProgress>("/agent/collections/progress/", "GET")
}

// ========== LOAN APPLICATIONS ==========

export interface LoanApplicationData {
  id?: string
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
  status?: string
  created_at?: string
  updated_at?: string
  approved_by?: string
  rejection_reason?: string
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

/**
 * Get all loan applications with optional filters
 * Available to Admin, Agent, and Customer
 */
export async function getLoanApplications(filters?: {
  status?: string
  limit?: number
  offset?: number
}): Promise<ApiResponse<LoanApplicationResponse[]>> {
  let url = "/loans/"
  
  if (filters) {
    const params = new URLSearchParams()
    if (filters.status) params.append("status", filters.status)
    if (filters.limit) params.append("limit", filters.limit.toString())
    if (filters.offset) params.append("offset", filters.offset.toString())
    if (params.toString()) url += `?${params.toString()}`
  }

  const response = await apiCall<any>(url, "GET")
  if (response.success) {
    return { success: true, data: response.data?.results || response.data }
  }
  return response
}

/**
 * Get single loan application details
 */
export async function getLoanApplicationDetails(
  applicationId: string
): Promise<ApiResponse<LoanApplicationResponse>> {
  return apiCall<LoanApplicationResponse>(
    `/loan-applications/${applicationId}/`,
    "GET"
  )
}

/**
 * Submit a new loan application
 */
export async function submitLoanApplication(
  applicationData: LoanApplicationData
): Promise<ApiResponse<LoanApplicationResponse>> {
  const response = await apiCall<LoanApplicationResponse>(
    "/loan-applications/",
    "POST",
    applicationData
  )
  
  if (response.success) {
    return {
      success: true,
      data: response.data,
      message: "Application submitted successfully",
    }
  }
  return response
}

/**
 * Update loan application status (Admin only)
 * Can approve, reject, or mark as processing
 */
export async function updateLoanApplicationStatus(
  applicationId: string,
  status: "approved" | "rejected" | "processing",
  rejectionReason?: string
): Promise<ApiResponse<LoanApplicationResponse>> {
  const payload: any = { status }
  if (rejectionReason) {
    payload.rejection_reason = rejectionReason
  }

  const response = await apiCall<LoanApplicationResponse>(
    `/loan-applications/${applicationId}/update-status/`,
    "PATCH",
    payload
  )
  
  if (response.success) {
    return {
      success: true,
      data: response.data,
      message: "Application status updated successfully",
    }
  }
  return response
}

// ========== UTILITY FUNCTIONS ==========

export function getStoredToken(): string | null {
  return localStorage.getItem("token")
}

export function getStoredUser(): any {
  const user = localStorage.getItem("user")
  return user ? JSON.parse(user) : null
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem("token")
}

export function handleApiError(error: any): string {
  if (error.error) {
    return error.error
  }
  return error.message || "An error occurred"
}
