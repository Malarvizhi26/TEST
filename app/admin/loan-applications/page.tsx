"use client"

import { useState } from "react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { LoanApplicationsList } from "@/components/loan-applications-list"
import { LoanApplicationForm } from "@/components/loan-application-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import Link from "next/link"
import { Plus, FileText, TrendingUp, Clock } from "lucide-react"

export default function AdminLoanApplicationsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const handleSuccess = () => {
    setIsDialogOpen(false)
    // The LoanApplicationsList component should refresh automatically via its own logic
    // Or we could add a key prop that changes to force re-render
    window.location.reload() // Simple refresh for now
  }
  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <DashboardHeader />
      
      <main className="flex-1 p-6 space-y-8">
        {/* Header Section */}
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl opacity-5"></div>
          <Card className="relative border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <FileText className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h1 className="text-3xl font-bold text-gray-900">Loan Applications</h1>
                      <p className="text-gray-600 mt-1">Comprehensive loan application management system</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>Real-time updates</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      <span>Advanced analytics</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    asChild 
                    className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                  >
                    <Link href="/admin/reports">
                      <TrendingUp className="h-4 w-4" />
                      View Reports
                    </Link>
                  </Button>
                  <Button 
                    onClick={() => setIsDialogOpen(true)}
                    className="gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
                  >
                    <Plus className="h-4 w-4" />
                    New Application
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <LoanApplicationsList />
      </main>

      {/* New Application Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Create New Loan Application</DialogTitle>
            <DialogDescription>
              Fill in the details below to create a new loan application
            </DialogDescription>
          </DialogHeader>
          <LoanApplicationForm onSuccess={handleSuccess} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
