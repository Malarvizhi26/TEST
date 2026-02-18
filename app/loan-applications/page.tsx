import { LoanApplicationsList } from "@/components/loan-applications-list"

export const metadata = {
  title: "My Loan Applications",
  description: "View your loan applications",
}

export default function LoanApplicationsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Loan Applications</h1>
          <p className="text-gray-600 mt-2">View and track your loan applications</p>
        </div>
        <LoanApplicationsList />
      </div>
    </div>
  )
}
