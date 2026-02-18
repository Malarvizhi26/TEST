"use client"

import React, { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth, getRoleDashboard } from "@/lib/auth-context"
import { Loader2 } from "lucide-react"

interface AuthGuardProps {
  children: React.ReactNode
  /** Which roles are allowed to access this route */
  allowedRoles?: string[]
  /** Redirect path if not authenticated (defaults to /) */
  loginPath?: string
}

/**
 * AuthGuard wraps protected pages to enforce authentication and role-based access.
 * Usage:
 *   <AuthGuard allowedRoles={["master_admin"]}>
 *     <AdminDashboard />
 *   </AuthGuard>
 */
export function AuthGuard({
  children,
  allowedRoles,
  loginPath = "/",
}: AuthGuardProps) {
  const { isAuthenticated, isLoading, user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    if (!isAuthenticated || !user) {
      router.push(loginPath)
      return
    }

    // Check role-based access
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      // Redirect to their correct dashboard instead of giving 403
      router.push(getRoleDashboard(user.role))
    }
  }, [isAuthenticated, isLoading, user, allowedRoles, loginPath, router])

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Verifying authentication...</p>
        </div>
      </div>
    )
  }

  // Not authenticated
  if (!isAuthenticated || !user) {
    return null
  }

  // Role check
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return null
  }

  return <>{children}</>
}
