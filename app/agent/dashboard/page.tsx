import { AgentKPICards } from "@/components/agent/agent-kpi-cards"
import { TodaysCollections } from "@/components/agent/todays-collections"
import { CollectionProgress } from "@/components/agent/collection-progress"
import { RecentPayments } from "@/components/agent/recent-payments"

export default function AgentDashboardPage() {
  return (
    <div className="space-y-6 p-6">
      {/* KPI Cards */}
      <AgentKPICards />

      {/* Today's Collections - Full Width */}
      <TodaysCollections />
      
      {/* Bottom Section Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Progress */}
        <CollectionProgress />
        
        {/* Recent Payments */}
        <RecentPayments />
      </div>
    </div>
  )
}
