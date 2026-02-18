import { LoginForm } from "@/components/login-form"
import { LoginSidebar } from "@/components/login-sidebar"
import Link from "next/link"

export default function LoginPage() {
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
                Welcome back
              </h2>
              <p className="text-muted-foreground mt-2">
                Sign in to access your role-based dashboard
              </p>
            </div>

            <LoginForm />

            <div className="mt-8 text-center">
              <p className="text-sm text-muted-foreground">
                {"Don't have an account? "}
                <Link 
                  href="/signup" 
                  className="font-semibold text-accent hover:text-accent/80 transition-colors"
                >
                  Sign up
                </Link>
              </p>
            </div>
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            By signing in, you agree to our{" "}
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
