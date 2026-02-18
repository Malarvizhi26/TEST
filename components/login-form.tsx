"use client"

import React from "react"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Mail, Lock, Loader2, Eye, EyeOff, AlertCircle } from "lucide-react"
import { login } from "@/lib/api-client"
import { useAuth, getRoleDashboard } from "@/lib/auth-context"
import { validateEmail, validatePassword, sanitizeInput } from "@/lib/validation"

// Rate limiting: max 5 attempts in 15 minutes
const MAX_LOGIN_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 15 * 60 * 1000

export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [errorMsg, setErrorMsg] = useState("")
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [loginAttempts, setLoginAttempts] = useState(0)
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null)

  const router = useRouter()
  const auth = useAuth()
  const emailInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMounted(true)
    // Restore lockout state from sessionStorage
    const storedLockout = sessionStorage.getItem("loginLockoutUntil")
    const storedAttempts = sessionStorage.getItem("loginAttempts")
    if (storedLockout) {
      const lockout = parseInt(storedLockout, 10)
      if (Date.now() < lockout) {
        setLockoutUntil(lockout)
        setLoginAttempts(parseInt(storedAttempts || "0", 10))
      } else {
        sessionStorage.removeItem("loginLockoutUntil")
        sessionStorage.removeItem("loginAttempts")
      }
    }
    // If already authenticated, redirect
    if (auth.isAuthenticated && auth.user) {
      router.push(getRoleDashboard(auth.user.role))
    }
  }, [auth.isAuthenticated, auth.user, router])

  // Lockout countdown timer
  useEffect(() => {
    if (!lockoutUntil) return
    const interval = setInterval(() => {
      if (Date.now() >= lockoutUntil) {
        setLockoutUntil(null)
        setLoginAttempts(0)
        sessionStorage.removeItem("loginLockoutUntil")
        sessionStorage.removeItem("loginAttempts")
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [lockoutUntil])

  const formatLoginError = (data: any) => {
    if (!data) return "Invalid email or password"
    if (typeof data === "string") return data
    if (Array.isArray(data)) return data.join(" ")
    if (data.error) return data.error
    if (data.detail) return data.detail
    if (data.non_field_errors) return data.non_field_errors.join(" ")
    // Don't reveal which field is wrong for security
    if (data.email || data.password) return "Invalid email or password"
    return "Invalid email or password"
  }

  const getLockoutMessage = (): string | null => {
    if (!lockoutUntil) return null
    const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000)
    const minutes = Math.floor(remaining / 60)
    const seconds = remaining % 60
    return `Too many login attempts. Try again in ${minutes}m ${seconds}s`
  }

  const validateForm = (): boolean => {
    const errors: { email?: string; password?: string } = {}

    const emailError = validateEmail(email)
    if (emailError) errors.email = emailError

    const passwordError = validatePassword(password)
    if (passwordError) errors.password = passwordError

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg("")
    setFieldErrors({})

    // Check lockout
    if (lockoutUntil && Date.now() < lockoutUntil) {
      setErrorMsg(getLockoutMessage() || "Too many attempts. Please wait.")
      return
    }

    // Validate form
    if (!validateForm()) return

    setLoading(true)

    try {
      const sanitizedEmail = sanitizeInput(email.trim().toLowerCase())
      const result = await login(sanitizedEmail, password)

      if (result.ok) {
        const data = result.data

        // Reset login attempts on success
        setLoginAttempts(0)
        sessionStorage.removeItem("loginLockoutUntil")
        sessionStorage.removeItem("loginAttempts")

        // Use auth context instead of direct localStorage
        auth.login(data.token, data.user)

        // Redirect based on role
        router.push(getRoleDashboard(data.user.role))
      } else {
        // Track failed attempts
        const newAttempts = loginAttempts + 1
        setLoginAttempts(newAttempts)
        sessionStorage.setItem("loginAttempts", newAttempts.toString())

        if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
          const lockout = Date.now() + LOCKOUT_DURATION_MS
          setLockoutUntil(lockout)
          sessionStorage.setItem("loginLockoutUntil", lockout.toString())
          setErrorMsg(`Account temporarily locked. Too many failed attempts.`)
        } else {
          setErrorMsg(formatLoginError(result.data))
          if (newAttempts >= 3) {
            setErrorMsg(
              `${formatLoginError(result.data)} (${MAX_LOGIN_ATTEMPTS - newAttempts} attempts remaining)`
            )
          }
        }
      }
    } catch (error) {
      setErrorMsg("Unable to connect to server. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  const isLockedOut = lockoutUntil !== null && Date.now() < lockoutUntil

  return (
    <form onSubmit={handleLogin} className="space-y-6" noValidate>
      {(errorMsg || isLockedOut) && (
        <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3 rounded-lg">
          <AlertCircle className="h-5 w-5 flex-shrink-0" />
          <span>{isLockedOut ? getLockoutMessage() : errorMsg}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium text-foreground">
          Email address
        </Label>
        <div className="relative">
          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            ref={emailInputRef}
            id="email"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
            }}
            required
            disabled={isLockedOut}
            aria-invalid={!!fieldErrors.email}
            aria-describedby={fieldErrors.email ? "email-error" : undefined}
            className={`h-12 pl-11 bg-background border-input ${fieldErrors.email ? "border-destructive" : ""}`}
            autoComplete="email"
          />
        </div>
        {fieldErrors.email && (
          <p id="email-error" className="text-xs text-destructive mt-1">{fieldErrors.email}</p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="text-sm font-medium text-foreground">
            Password
          </Label>
          <Link 
            href="/forgot-password" 
            className="text-sm font-medium text-accent hover:text-accent/80 transition-colors"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }))
            }}
            required
            disabled={isLockedOut}
            aria-invalid={!!fieldErrors.password}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className={`h-12 pl-11 pr-11 bg-background border-input ${fieldErrors.password ? "border-destructive" : ""}`}
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
            <span className="sr-only">
              {showPassword ? "Hide password" : "Show password"}
            </span>
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="text-xs text-destructive mt-1">{fieldErrors.password}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Checkbox 
          id="remember" 
          checked={rememberMe}
          onCheckedChange={(checked) => setRememberMe(checked as boolean)}
        />
        <Label 
          htmlFor="remember" 
          className="text-sm text-muted-foreground cursor-pointer"
        >
          Remember me for 30 days
        </Label>
      </div>

      <Button
        type="submit"
        disabled={loading || isLockedOut}
        className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-base"
      >
        {loading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Signing in...
          </>
        ) : isLockedOut ? (
          "Account Locked"
        ) : (
          "Sign in"
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        Secure login with token-based authentication
      </p>
    </form>
  )
}
