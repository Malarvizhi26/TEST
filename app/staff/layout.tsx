"use client"

import React from "react"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { StaffSidebar } from "@/components/staff/staff-sidebar"
import { AuthGuard } from "@/components/auth-guard"

export default function StaffLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard allowedRoles={["staff"]}>
      <SidebarProvider>
        <StaffSidebar />
        <SidebarInset className="flex flex-col">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  )
}
