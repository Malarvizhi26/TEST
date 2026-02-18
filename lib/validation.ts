/**
 * Input Validation Utilities
 * Centralized validation for forms across the application
 */

// ========== EMAIL VALIDATION ==========
export function validateEmail(email: string): string | null {
  if (!email || !email.trim()) {
    return "Email address is required"
  }

  const trimmed = email.trim()

  // RFC 5322 simplified email regex
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  if (!emailRegex.test(trimmed)) {
    return "Please enter a valid email address"
  }

  if (trimmed.length > 254) {
    return "Email address is too long"
  }

  return null
}

// ========== PASSWORD VALIDATION ==========
export function validatePassword(password: string): string | null {
  if (!password) {
    return "Password is required"
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters"
  }

  if (password.length > 128) {
    return "Password must be less than 128 characters"
  }

  return null
}

export function validateStrongPassword(password: string): string | null {
  const basicError = validatePassword(password)
  if (basicError) return basicError

  if (password.length < 8) {
    return "Password must be at least 8 characters"
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter"
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter"
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number"
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    return "Password must contain at least one special character"
  }

  return null
}

export function getPasswordStrength(password: string): {
  score: number
  label: string
  color: string
} {
  let score = 0

  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password)) score++
  if (/[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score++

  if (score <= 2) return { score, label: "Weak", color: "bg-red-500" }
  if (score <= 4) return { score, label: "Medium", color: "bg-yellow-500" }
  return { score, label: "Strong", color: "bg-green-500" }
}

// ========== PHONE VALIDATION ==========
export function validatePhone(phone: string): string | null {
  if (!phone || !phone.trim()) {
    return "Phone number is required"
  }

  // Remove spaces, dashes, parentheses
  const cleaned = phone.replace(/[\s\-\(\)]/g, "")

  // Indian phone number validation (with or without +91)
  const phoneRegex = /^(\+91|91)?[6-9]\d{9}$/
  if (!phoneRegex.test(cleaned)) {
    return "Please enter a valid 10-digit phone number"
  }

  return null
}

// ========== AADHAAR VALIDATION ==========
export function validateAadhaar(aadhaar: string): string | null {
  if (!aadhaar || !aadhaar.trim()) return null // Optional field

  const cleaned = aadhaar.replace(/\s/g, "")

  if (!/^\d{12}$/.test(cleaned)) {
    return "Aadhaar number must be 12 digits"
  }

  // Verhoeff checksum validation (simplified)
  if (/^(\d)\1{11}$/.test(cleaned)) {
    return "Invalid Aadhaar number"
  }

  return null
}

// ========== PAN VALIDATION ==========
export function validatePAN(pan: string): string | null {
  if (!pan || !pan.trim()) return null // Optional field

  const cleaned = pan.trim().toUpperCase()

  if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleaned)) {
    return "PAN must be in format: ABCDE1234F"
  }

  return null
}

// ========== AMOUNT VALIDATION ==========
export function validateAmount(
  amount: string | number,
  options?: { min?: number; max?: number; fieldName?: string }
): string | null {
  const { min = 0, max, fieldName = "Amount" } = options || {}
  const numAmount = typeof amount === "string" ? parseFloat(amount) : amount

  if (isNaN(numAmount)) {
    return `${fieldName} must be a valid number`
  }

  if (numAmount < min) {
    return `${fieldName} must be at least ₹${min.toLocaleString()}`
  }

  if (max && numAmount > max) {
    return `${fieldName} cannot exceed ₹${max.toLocaleString()}`
  }

  return null
}

// ========== NAME VALIDATION ==========
export function validateName(name: string, fieldName: string = "Name"): string | null {
  if (!name || !name.trim()) {
    return `${fieldName} is required`
  }

  if (name.trim().length < 2) {
    return `${fieldName} must be at least 2 characters`
  }

  if (name.trim().length > 150) {
    return `${fieldName} is too long`
  }

  // Only allow letters, spaces, hyphens, apostrophes, and dots
  if (!/^[a-zA-Z\s\-'.]+$/.test(name.trim())) {
    return `${fieldName} contains invalid characters`
  }

  return null
}

// ========== INPUT SANITIZATION ==========
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, "") // Remove angle brackets (XSS)
    .replace(/javascript:/gi, "") // Remove javascript: URIs
    .replace(/on\w+\s*=/gi, "") // Remove inline event handlers
    .trim()
}

export function escapeHtml(str: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }
  return str.replace(/[&<>"']/g, (m) => map[m])
}

// ========== FORM HELPERS ==========
export interface FieldValidation {
  value: string
  validate: (value: string) => string | null
}

export function validateForm(
  fields: Record<string, FieldValidation>
): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const [key, field] of Object.entries(fields)) {
    const error = field.validate(field.value)
    if (error) errors[key] = error
  }

  return errors
}
