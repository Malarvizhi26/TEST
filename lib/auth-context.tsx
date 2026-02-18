"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"

// Types
export interface User {
  id: number
  email: string
  username: string
  role: "master_admin" | "collection_agent" | "staff"
}

export interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
}

interface AuthContextType extends AuthState {
  login: (token: string, user: User) => void
  logout: () => void
  updateUser: (user: Partial<User>) => void
  checkAuth: () => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Token expiry duration (24 hours in ms)
const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000

// Session storage keys
const STORAGE_KEYS = {
  token: "token",
  user: "user",
  isAuthenticated: "isAuthenticated",
  tokenTimestamp: "tokenTimestamp",
} as const

function getStoredAuth(): { token: string | null; user: User | null; isValid: boolean } {
  if (typeof window === "undefined") {
    return { token: null, user: null, isValid: false }
  }

  try {
    const token = localStorage.getItem(STORAGE_KEYS.token)
    const userStr = localStorage.getItem(STORAGE_KEYS.user)
    const timestamp = localStorage.getItem(STORAGE_KEYS.tokenTimestamp)
    const isAuth = localStorage.getItem(STORAGE_KEYS.isAuthenticated)

    if (!token || !userStr || isAuth !== "true") {
      return { token: null, user: null, isValid: false }
    }

    // Check token expiry
    if (timestamp) {
      const elapsed = Date.now() - parseInt(timestamp, 10)
      if (elapsed > TOKEN_EXPIRY_MS) {
        // Token expired - clear storage
        localStorage.removeItem(STORAGE_KEYS.token)
        localStorage.removeItem(STORAGE_KEYS.user)
        localStorage.removeItem(STORAGE_KEYS.isAuthenticated)
        localStorage.removeItem(STORAGE_KEYS.tokenTimestamp)
        return { token: null, user: null, isValid: false }
      }
    }

    const user = JSON.parse(userStr) as User
    return { token, user, isValid: true }
  } catch {
    return { token: null, user: null, isValid: false }
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  })

  const router = useRouter()

  // Initialize auth state from localStorage
  useEffect(() => {
    const stored = getStoredAuth()
    setAuthState({
      user: stored.isValid ? stored.user : null,
      token: stored.isValid ? stored.token : null,
      isAuthenticated: stored.isValid,
      isLoading: false,
    })
  }, [])

  // Periodic token expiry check (every 60s)
  useEffect(() => {
    const interval = setInterval(() => {
      const stored = getStoredAuth()
      if (!stored.isValid && authState.isAuthenticated) {
        setAuthState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
        })
        router.push("/")
      }
    }, 60_000)

    return () => clearInterval(interval)
  }, [authState.isAuthenticated, router])

  const loginFn = useCallback((token: string, user: User) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.token, token)
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user))
      localStorage.setItem(STORAGE_KEYS.isAuthenticated, "true")
      localStorage.setItem(STORAGE_KEYS.tokenTimestamp, Date.now().toString())
    }

    setAuthState({
      user,
      token,
      isAuthenticated: true,
      isLoading: false,
    })
  }, [])

  const logout = useCallback(async () => {
    // Call backend logout to invalidate token
    try {
      const token = localStorage.getItem(STORAGE_KEYS.token)
      if (token) {
        await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/auth/logout/`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Token ${token}`,
            },
          }
        )
      }
    } catch {
      // Logout locally even if API call fails
    }

    // Clear all auth data
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEYS.token)
      localStorage.removeItem(STORAGE_KEYS.user)
      localStorage.removeItem(STORAGE_KEYS.isAuthenticated)
      localStorage.removeItem(STORAGE_KEYS.tokenTimestamp)
    }

    setAuthState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
    })

    router.push("/")
  }, [router])

  const updateUser = useCallback((updates: Partial<User>) => {
    setAuthState((prev) => {
      if (!prev.user) return prev
      const updatedUser = { ...prev.user, ...updates }
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(updatedUser))
      }
      return { ...prev, user: updatedUser }
    })
  }, [])

  const checkAuth = useCallback((): boolean => {
    const stored = getStoredAuth()
    return stored.isValid
  }, [])

  return (
    <AuthContext.Provider
      value={{
        ...authState,
        login: loginFn,
        logout,
        updateUser,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

/**
 * Get the role-based redirect path for a user
 */
export function getRoleDashboard(role: string): string {
  switch (role) {
    case "master_admin":
      return "/admin/dashboard"
    case "collection_agent":
      return "/agent/dashboard"
    case "staff":
      return "/staff/dashboard"
    default:
      return "/admin/dashboard"
  }
}
