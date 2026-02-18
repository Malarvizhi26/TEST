"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { getRecentLoans, type LoanResponseFromAPI } from "@/lib/api-client"

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

const formatCurrency = (value: string | number) => {
  const numValue = typeof value === 'string' ? parseFloat(value) : value
  if (numValue >= 100000) {
    return `₹${(numValue / 100000).toFixed(2)}L`
  }
  if (numValue >= 1000) {
    return `₹${(numValue / 1000).toFixed(2)}K`
  }
  return `₹${numValue}`
}

const statusStyles: Record<string, string> = {
  active: "bg-green-500/10 text-green-500 border-green-500/20",
  pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
  overdue: "bg-red-500/10 text-red-500 border-red-500/20",
  closed: "bg-muted text-muted-foreground border-border",
}

const TableRowSkeleton = () => (
  <TableRow className="border-border">
    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
    <TableCell><Skeleton className="h-6 w-16" /></TableCell>
    <TableCell className="text-right"><Skeleton className="h-4 w-20 ml-auto" /></TableCell>
  </TableRow>
)

export function RecentActivity() {
  const [loans, setLoans] = useState<LoanResponseFromAPI[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLoans = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getRecentLoans(5)
        if (response.success && response.data) {
          setLoans(response.data)
        } else {
          setError(response.error || "Failed to fetch loans")
        }
      } catch (err) {
        setError("Error fetching loans")
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchLoans()
  }, [])

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-card-foreground">Recent Loans</CardTitle>
        <CardDescription>Latest loan applications and updates</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="p-4 text-sm text-destructive bg-destructive/10 rounded-lg">
            {error}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Loan ID</TableHead>
                <TableHead className="text-muted-foreground">Customer</TableHead>
                <TableHead className="text-muted-foreground">Type</TableHead>
                <TableHead className="text-muted-foreground">Amount</TableHead>
                <TableHead className="text-muted-foreground">Status</TableHead>
                <TableHead className="text-muted-foreground text-right">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                [1, 2, 3, 4, 5].map((i) => <TableRowSkeleton key={i} />)
              ) : loans.length > 0 ? (
                loans.map((loan) => (
                  <TableRow key={loan.loan_id} className="border-border">
                    <TableCell className="font-medium text-card-foreground">
                      {loan.loan_id}
                    </TableCell>
                    <TableCell className="text-card-foreground">{loan.customer.name}</TableCell>
                    <TableCell className="text-muted-foreground">{loan.loan_type.name}</TableCell>
                    <TableCell className="text-card-foreground font-medium">
                      {formatCurrency(loan.principal_amount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusStyles[loan.loan_status] || statusStyles.pending}>
                        {loan.loan_status?.charAt(0).toUpperCase() + loan.loan_status?.slice(1) || 'Pending'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-right">
                      {formatDate(loan.created_at)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No recent loans found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
