"use client"

import { useEffect, useState } from "react"
import { 
  CheckCircle2, 
  IndianRupee,
  Banknote,
  Smartphone,
  CreditCard
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getRecentPayments } from "@/lib/api-client"

const paymentModeIcons = {
  cash: Banknote,
  upi: Smartphone,
  bank_transfer: CreditCard,
  card: CreditCard,
}

export function RecentPayments() {
  const [payments, setPayments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const response = await getRecentPayments()
        if (response.success && response.data) {
          setPayments(response.data)
        }
      } catch (error) {
        console.error('Error fetching payments:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchPayments()
  }, [])

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold text-card-foreground">Recent Payments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-secondary"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-secondary rounded w-3/4"></div>
                  <div className="h-3 bg-secondary rounded w-1/2"></div>
                </div>
                <div className="h-4 bg-secondary rounded w-16"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  const totalCollected = payments.reduce((sum, p) => sum + p.amount, 0)

  return (
    <Card className="bg-card border-border h-fit">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg font-semibold text-card-foreground">Recent Payments</CardTitle>
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Total Collected</p>
          <p className="text-lg font-bold text-accent flex items-center justify-end">
            <IndianRupee className="h-4 w-4" />
            {totalCollected.toLocaleString()}
          </p>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {payments.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <CheckCircle2 className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No recent payments</p>
            <p className="text-sm">Payments will appear here once collected</p>
          </div>
        ) : (
          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {payments.map((payment) => {
              const ModeIcon = paymentModeIcons[payment.mode as keyof typeof paymentModeIcons] || Banknote
              return (
                <div key={payment.id} className="flex items-center justify-between p-4 hover:bg-secondary/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-green-500/10 flex items-center justify-center">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    </div>
                    <div>
                      <p className="font-medium text-card-foreground">{payment.customerName}</p>
                      <p className="text-sm text-muted-foreground">{payment.loanId}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-card-foreground flex items-center justify-end">
                      <IndianRupee className="h-4 w-4" />
                      {payment.amount.toLocaleString()}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground justify-end">
                      <ModeIcon className="h-3 w-3" />
                      <span>{payment.time}</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
