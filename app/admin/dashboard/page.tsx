import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { KPICards } from "@/components/dashboard/kpi-cards"
import { LoanChart } from "@/components/dashboard/loan-chart"
import { CollectionChart } from "@/components/dashboard/collection-chart"
import { RecentActivity } from "@/components/dashboard/recent-activity"

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <DashboardHeader />
      
      <main className="flex-1 p-4 md:p-6 space-y-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Dashboard Overview</h1>
              <p className="text-slate-600">
                Welcome back! Here's your loan management summary for today.
              </p>
            </div>
            <div className="hidden md:flex items-center space-x-2 text-sm text-slate-500">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live Data</span>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">Key Metrics</h2>
          <KPICards />
        </div>

        {/* Charts Section */}
        <div className="space-y-6">
          <h2 className="text-lg font-semibold text-slate-800">Performance Analytics</h2>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-900">Loan Performance</h3>
                <p className="text-sm text-slate-600">Monthly loan disbursement trends</p>
              </div>
              <div className="p-4">
                <LoanChart />
              </div>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-100">
                <h3 className="font-semibold text-slate-900">Collection Performance</h3>
                <p className="text-sm text-slate-600">Monthly collection vs targets</p>
              </div>
              <div className="p-4">
                <CollectionChart />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-800">Recent Activity</h2>
          <div className="bg-white rounded-xl shadow-sm border border-slate-200">
            <RecentActivity />
          </div>
        </div>
      </main>
    </div>
  )
}
