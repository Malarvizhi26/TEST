import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LoanApplicationDetail } from "@/components/loan-application-detail"

export const metadata = {
  title: "Loan Application Details",
  description: "View and manage loan application details",
}

export default async function AdminLoanApplicationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  
  // Handle undefined or invalid ID
  if (!id || id === 'undefined') {
    return (
      <div className="space-y-6">
        <div>
          <Button variant="ghost" asChild>
            <Link href="/admin/loan-applications">← Back to Applications</Link>
          </Button>
        </div>
        <div className="text-center py-12">
          <p className="text-gray-500">Invalid loan application ID</p>
          <Button asChild className="mt-4">
            <Link href="/admin/loan-applications">Return to Applications</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <Button variant="ghost" asChild>
          <Link href="/admin/loan-applications">← Back to Applications</Link>
        </Button>
      </div>
      <LoanApplicationDetail applicationId={id} isAdmin={true} />
    </div>
  )
}
