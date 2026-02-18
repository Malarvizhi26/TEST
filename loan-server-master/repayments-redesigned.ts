export interface Repayment {
  id: number
  loan_id: number
  schedule_id: number
  amount_paid: string
  payment_date: string
  payment_method: "cash" | "bank_transfer" | "cheque" | "online"
  transaction_id?: string
  collected_by: number
  status: "completed" | "pending" | "failed"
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

// Get all repayments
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
    const token = localStorage.getItem("token")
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
      headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json",
      },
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

// Record new repayment
export async function recordRepayment(
  repaymentData: {
    loan_id: number
    schedule_id: number
    amount_paid: string
    payment_method: "cash" | "bank_transfer" | "cheque" | "online"
    transaction_id?: string
    notes?: string
  }
): Promise<ApiResponse<Repayment>> {
  try {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/repayments/`, {
      method: "POST",
      headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json",
      },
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

// Update repayment
export async function updateRepayment(
  repaymentId: number,
  updateData: {
    amount_paid?: string
    payment_method?: "cash" | "bank_transfer" | "cheque" | "online"
    transaction_id?: string
    status?: "completed" | "pending" | "failed"
    notes?: string
  }
): Promise<ApiResponse<Repayment>> {
  try {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/repayments/${repaymentId}/`, {
      method: "PATCH",
      headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json",
      },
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

// Get repayments for specific loan
export async function getLoanRepayments(
  loanId: string | number
): Promise<ApiResponse<RepaymentWithDetails[]>> {
  try {
    const token = localStorage.getItem("token")
    const response = await fetch(`${API_BASE_URL}/loans/${loanId}/repayments/`, {
      method: "GET",
      headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json",
      },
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

// Repayment Summary/Stats
export interface RepaymentStats {
  total_repayments: number
  completed_today: number
  pending_repayments: number
  failed_repayments: number
  total_amount_collected: string
  expected_amount: string
  collection_rate: number
  avg_repayment_amount: string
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
    const token = localStorage.getItem("token")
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
      headers: {
        "Authorization": `Token ${token}`,
        "Content-Type": "application/json",
      },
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