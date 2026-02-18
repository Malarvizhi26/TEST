import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LoanApplicationDetail } from "@/components/loan-application-detail"

export const metadata = {
  title: "Loan Application Details",
  description: "View loan application details",
}

export default function LoanApplicationDetailPage({ params }: { params: { id: string } }) {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" asChild>
            <Link href="/loan-applications">← Back to Applications</Link>
          </Button>
        </div>
        <LoanApplicationDetail applicationId={params.id} isAdmin={false} />
      </div>
    </div>
  )
}
