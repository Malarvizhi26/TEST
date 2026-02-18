"use client"

import React from "react"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AgentSidebar } from "@/components/agent/agent-sidebar"
import { AgentHeader } from "@/components/agent/agent-header"
import { AuthGuard } from "@/components/auth-guard"

export default function AgentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard allowedRoles={["collection_agent"]}>
      <SidebarProvider>
        <AgentSidebar />
        <SidebarInset>
          <AgentHeader />
          <main className="flex-1 p-6 bg-background">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  )
}
