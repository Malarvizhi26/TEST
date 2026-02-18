import { RepaymentsTable } from "@/components/repayments-table"
import { CollectionsDashboard } from "@/components/collections-dashboard"
import { RepaymentStats } from "@/components/repayment-stats"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function RepaymentsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Repayments & Collections</h1>
          <p className="text-muted-foreground">
            Track EMI payments and manage collections data
          </p>
        </div>
      </div>

      <Tabs defaultValue="repayments" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="repayments">Repayments</TabsTrigger>
          <TabsTrigger value="collections">Collections</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="repayments" className="space-y-6">
          <RepaymentsTable />
        </TabsContent>

        <TabsContent value="collections" className="space-y-6">
          <CollectionsDashboard />
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <RepaymentStats />
        </TabsContent>
      </Tabs>
    </div>
  )
}