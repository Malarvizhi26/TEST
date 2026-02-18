import { LoanApplicationForm } from "@/components/loan-application-form"

export const metadata = {
  title: "New Loan Application",
  description: "Apply for a new loan",
}

export default function AdminLoanApplicationPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        <LoanApplicationForm />
      </div>
    </div>
  )
}