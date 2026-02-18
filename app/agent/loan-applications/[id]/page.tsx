import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LoanApplicationDetail } from "@/components/loan-application-detail"

export const metadata = {
  title: "Loan Application Details",
  description: "View loan application details",
}

export default async function AgentLoanApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  
  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" asChild>
          <Link href="/agent/loan-applications">← Back to Applications</Link>
        </Button>
      </div>
      <LoanApplicationDetail applicationId={id} isAdmin={false} />
    </div>
  )
}
