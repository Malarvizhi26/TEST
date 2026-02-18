"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { LoginSidebar } from "@/components/login-sidebar"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Mail, User, Lock, Phone, Loader2, AlertCircle } from "lucide-react"
import { signup } from "@/lib/api-client"
import { useAuth, getRoleDashboard } from "@/lib/auth-context"
import { validateEmail, validateName, validatePassword, validatePhone, sanitizeInput } from "@/lib/validation"

export default function SignUpPage() {
  const router = useRouter()
  const auth = useAuth()
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: ""
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    email?: string
    phone?: string
    password?: string
    confirmPassword?: string
    role?: string
  }>({})

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setFieldErrors({})

    // Validate all fields
    const errors: typeof fieldErrors = {}

    const nameError = validateName(formData.name.trim(), "Full name")
    if (nameError) errors.name = nameError

    const emailError = validateEmail(formData.email)
    if (emailError) errors.email = emailError

    if (formData.phone.trim()) {
      const phoneError = validatePhone(formData.phone)
      if (phoneError) errors.phone = phoneError
    }

    if (!formData.role) {
      errors.role = "Please select a role"
    }

    const passwordError = validatePassword(formData.password)
    if (passwordError) {
      errors.password = passwordError
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = "Please confirm your password"
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match"
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setLoading(false)
      return
    }

    try {
      // Map role from UI values to backend values
      const roleMapping: Record<string, string> = {
        "admin": "master_admin",
        "staff": "staff",
        "agent": "collection_agent"
      }

      const result = await signup({
        username: sanitizeInput(formData.email.split("@")[0]), // Use email prefix as username
        email: sanitizeInput(formData.email.trim().toLowerCase()),
        password: formData.password,
        role: roleMapping[formData.role] || "collection_agent"
      })

      if (result.ok) {
        const data = result.data
        // Auto-login after successful signup
        auth.login(data.token, data.user)
        
        // Redirect to appropriate dashboard
        router.push(getRoleDashboard(data.user.role))
      } else {
        // Handle backend errors
        if (result.data.email) {
          const emailErrors = Array.isArray(result.data.email) 
            ? result.data.email.join(" ") 
            : result.data.email
          setFieldErrors({ email: emailErrors })
        } else if (result.data.username) {
          setError("This email is already registered")
        } else if (result.data.error) {
          setError(result.data.error)
        } else {
          setError("Failed to create account. Please try again.")
        }
      }
    } catch (err) {
      setError("Unable to connect to server. Please check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    // Clear field error when user types
    if (fieldErrors[field as keyof typeof fieldErrors]) {
      setFieldErrors(prev => ({ ...prev, [field]: undefined }))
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
            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight text-card-foreground">
                Create Account
              </h2>
              <p className="text-muted-foreground mt-2">
                Sign up to get started with LoanFlow
              </p>
            </div>

            {error && (
              <div className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm px-4 py-3 rounded-lg mb-6">
                <AlertCircle className="h-5 w-5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    required
                    aria-invalid={!!fieldErrors.name}
                    className={`pl-11 ${fieldErrors.name ? "border-destructive" : ""}`}
                    autoComplete="name"
                  />
                </div>
                {fieldErrors.name && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    required
                    aria-invalid={!!fieldErrors.email}
                    className={`pl-11 ${fieldErrors.email ? "border-destructive" : ""}`}
                    autoComplete="email"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    aria-invalid={!!fieldErrors.phone}
                    className={`pl-11 ${fieldErrors.phone ? "border-destructive" : ""}`}
                    autoComplete="tel"
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.phone}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select 
                  value={formData.role} 
                  onValueChange={(value) => updateField("role", value)}
                >
                  <SelectTrigger className={fieldErrors.role ? "border-destructive" : ""}>
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Master Admin</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="agent">Collection Agent</SelectItem>
                  </SelectContent>
                </Select>
                {fieldErrors.role && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.role}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Create a password (min 6 characters)"
                    value={formData.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    required
                    aria-invalid={!!fieldErrors.password}
                    className={`pl-11 ${fieldErrors.password ? "border-destructive" : ""}`}
                    autoComplete="new-password"
                  />
                </div>
                {fieldErrors.password && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.password}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={(e) => updateField("confirmPassword", e.target.value)}
                    required
                    aria-invalid={!!fieldErrors.confirmPassword}
                    className={`pl-11 ${fieldErrors.confirmPassword ? "border-destructive" : ""}`}
                    autoComplete="new-password"
                  />
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="text-xs text-destructive mt-1">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-base mt-6" 
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link 
                  href="/" 
                  className="font-semibold text-accent hover:text-accent/80 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            By signing up, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-foreground">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline hover:text-foreground">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}