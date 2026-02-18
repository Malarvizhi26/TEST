import { LoanApplicationsList } from "@/components/loan-applications-list"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export const metadata = {
  title: "Loan Applications",
  description: "View loan applications",
}

export default function AgentLoanApplicationsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Loan Applications</h1>
          <p className="text-gray-600 mt-2">View and manage customer loan applications</p>
        </div>
        <Button asChild>
          <Link href="/loan-application">New Application</Link>
        </Button>
      </div>
      <LoanApplicationsList />
    </div>
  )
}
