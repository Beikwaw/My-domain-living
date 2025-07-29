"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, Loader2, Eye, EyeOff } from "lucide-react"

// Admin credentials for direct login
const ADMIN_CREDENTIALS = {
  "obsadmin@mydomainliving.co.za": "Obs*manage25",
  "saltadmin@mydomainliving.co.za": "SaltM@nage25",
  "rentals@newgroundsliving.co.za": "Rentals#25ng",
  "reztekportal@gmail.com": "Test123!"
}

export default function AdminLoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      console.log(`Attempting direct admin login with email: ${email}`)
      
      // Check if email and password match our predefined admin credentials
      if (!ADMIN_CREDENTIALS[email as keyof typeof ADMIN_CREDENTIALS]) {
        console.log("Email not found in admin list")
        throw new Error("Invalid email or password")
      }
      
      if (ADMIN_CREDENTIALS[email as keyof typeof ADMIN_CREDENTIALS] !== password) {
        console.log("Password doesn't match")
        throw new Error("Invalid email or password")
      }
      
      console.log("Credentials match, creating direct session")
      
      // Create direct session
      const response = await fetch("/api/auth/direct-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
        credentials: "include",
      })

      const responseText = await response.text()
      console.log(`Direct login API response status: ${response.status}`)
      console.log(`Direct login API response: ${responseText}`)
      
      let responseData
      try {
        responseData = JSON.parse(responseText)
      } catch (e) {
        console.log(`Error parsing response: ${e}`)
      }
      
      if (!response.ok) {
        console.log(`Session creation failed: ${JSON.stringify(responseData || {})}`)
        setError("Failed to create admin session. Please try again.")
        setLoading(false)
        return
      }

      // Successful login - redirect to admin dashboard
      console.log("Login successful, redirecting to dashboard")
      router.push("/admin/dashboard")
    } catch (error: any) {
      console.log(`Login error: ${error.message || "Unknown error"}`)
      setError(error.message || "Failed to login. Please check your credentials.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gray-900 rounded-lg border border-gray-800 p-8">
        <div className="text-center mb-8">
          <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={150} height={90} className="mx-auto mb-4" />
          <h1 className="text-2xl font-bold">Admin Login</h1>
          <p className="text-gray-400 mt-2">Sign in to access the admin dashboard</p>
        </div>

        {error && (
          <Alert className="mb-6 bg-red-900/20 border-red-600/50 text-red-200">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-gray-800 border-gray-700"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-gray-800 border-gray-700 pr-10"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          <Link href="/" className="text-red-500 hover:text-red-400">
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
