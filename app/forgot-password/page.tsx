"use client"

import React, { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoginSidebar } from "@/components/login-sidebar"
import { Mail, ArrowLeft, Loader2, CheckCircle2, AlertCircle } from "lucide-react"
import { validateEmail, sanitizeInput } from "@/lib/validation"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState("")
  const [fieldError, setFieldError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setFieldError("")

    const emailError = validateEmail(email)
    if (emailError) {
      setFieldError(emailError)
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/auth/password-reset/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sanitizeInput(email.trim().toLowerCase()) }),
      })

      // Always show success message to prevent email enumeration
      setSent(true)
    } catch {
      // Still show success to prevent email enumeration
      setSent(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-background">
      <LoginSidebar />

      <div className="flex-1 flex flex-col justify-center px-6 py-12 lg:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden mb-10">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">LoanFlow</h1>
          </div>

          <div className="bg-card rounded-2xl shadow-lg border border-border p-8 lg:p-10">
            {sent ? (
              <div className="text-center space-y-6">
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-card-foreground">
                    Check your email
                  </h2>
                  <p className="text-muted-foreground mt-2">
                    If an account exists for <strong>{email}</strong>, we&apos;ve sent password reset
                    instructions to your email address.
                  </p>
                </div>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Didn&apos;t receive the email? Check your spam folder or try again.
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSent(false)
                      setEmail("")
                    }}
                    className="w-full"
                  >
                    Try another email
                  </Button>
                </div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-accent/80 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to sign in
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-bold tracking-tight text-card-foreground">
                    Reset your password
                  </h2>
                  <p className="text-muted-foreground mt-2">
                    Enter the email address associated with your account and we&apos;ll send you a
                    link to reset your password.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                  {error && (
                    <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3 rounded-lg">
                      <AlertCircle className="h-5 w-5 flex-shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium text-foreground">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="name@company.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          if (fieldError) setFieldError("")
                        }}
                        required
                        aria-invalid={!!fieldError}
                        className={`h-12 pl-11 bg-background border-input ${fieldError ? "border-destructive" : ""}`}
                        autoComplete="email"
                        autoFocus
                      />
                    </div>
                    {fieldError && (
                      <p className="text-xs text-destructive mt-1">{fieldError}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-base"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      "Send reset link"
                    )}
                  </Button>
                </form>

                <div className="mt-6 text-center">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2 text-sm font-medium text-accent hover:text-accent/80 transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to sign in
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
