"use client"

import { 
  Wallet, 
  Users, 
  IndianRupee, 
  TrendingUp,
  Landmark
} from "lucide-react"

const features = [
  {
    icon: Wallet,
    title: "Loan Management",
    description: "Create, track and manage loan applications with EMI scheduling"
  },
  {
    icon: IndianRupee,
    title: "Collections & Repayments",
    description: "Daily collection tracking with agent assignment"
  },
  {
    icon: Users,
    title: "Customer Management",
    description: "Complete customer profiles with KYC and document management"
  },
  {
    icon: TrendingUp,
    title: "Analytics & Reporting",
    description: "Real-time dashboards with performance metrics and insights"
  }
]

export function LoginSidebar() {
  return (
    <div className="hidden lg:flex lg:w-1/2 bg-sidebar text-sidebar-foreground flex-col justify-between p-12">
      <div>
        <div className="flex items-center gap-3 mb-16">
          <div className="h-10 w-10 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Landmark className="h-6 w-6 text-sidebar-primary-foreground" />
          </div>
          <span className="text-2xl font-bold tracking-tight">LoanFlow</span>
        </div>

        <div className="space-y-2 mb-12">
          <h1 className="text-4xl font-bold leading-tight text-balance">
            Complete Loan Management Platform
          </h1>
          <p className="text-lg text-sidebar-foreground/70 leading-relaxed">
            Role-based management of loans, customers, collections, and payments with real-time analytics.
          </p>
        </div>

        <div className="space-y-6">
          {features.map((feature, index) => (
            <div key={index} className="flex items-start gap-4">
              <div className="h-10 w-10 rounded-lg bg-sidebar-accent flex items-center justify-center flex-shrink-0">
                <feature.icon className="h-5 w-5 text-sidebar-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-sidebar-foreground">{feature.title}</h3>
                <p className="text-sm text-sidebar-foreground/60">{feature.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-8 border-t border-sidebar-border">
        <div className="grid grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-sidebar-primary">245+</div>
            <div className="text-sm text-sidebar-foreground/60">Active Users</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-sidebar-primary">45.2L</div>
            <div className="text-sm text-sidebar-foreground/60">Active Loans</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-sidebar-primary">98%</div>
            <div className="text-sm text-sidebar-foreground/60">System Health</div>
          </div>
        </div>
      </div>
    </div>
  )
}
