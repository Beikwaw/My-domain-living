"use client"

import { useState } from "react"
import { signInWithEmailAndPassword } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"

export default function TestLoginPage() {
  const [email, setEmail] = useState("reztekportal@gmail.com")
  const [password, setPassword] = useState("Test123!")
  const [result, setResult] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)
    setError("")
    setResult("")

    try {
      console.log(`Attempting login with email: ${email}`)
      
      // Step 1: Sign in with Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const user = userCredential.user
      console.log(`Firebase auth successful for user: ${user.uid}`)
      console.log(`User email: ${user.email}`)
      
      // Step 2: Get the ID token
      const idToken = await user.getIdToken(true)
      console.log("Got ID token")
      
      // Step 3: Create session cookie
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        credentials: "include",
      })

      const responseText = await response.text()
      console.log(`Login API response status: ${response.status}`)
      console.log(`Login API response: ${responseText}`)
      
      let responseData
      try {
        responseData = JSON.parse(responseText)
      } catch (e) {
        console.log(`Error parsing response: ${e}`)
      }
      
      if (!response.ok) {
        setError(`Session creation failed: ${JSON.stringify(responseData || {})}`)
      } else {
        setResult(`Login successful! Response: ${JSON.stringify(responseData || {})}`)
        
        // Step 4: Verify admin status
        const adminCheckResponse = await fetch("/api/auth/check-admin", {
          credentials: "include",
        })
        
        const adminCheckData = await adminCheckResponse.json()
        console.log("Admin check response:", adminCheckData)
        
        setResult(prev => `${prev}\n\nAdmin check: ${JSON.stringify(adminCheckData)}`)
      }
    } catch (error: any) {
      console.error("Login error:", error)
      setError(`Error: ${error.code || "unknown"} - ${error.message || "No message"}`)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTestAdmin = async () => {
    setLoading(true)
    setError("")
    setResult("")

    try {
      const response = await fetch("/api/auth/create-test-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email: "reztekportal@gmail.com", 
          password: "Test123!", 
          role: "main_admin" 
        }),
      })

      const data = await response.json()
      setResult(`Created test admin: ${JSON.stringify(data)}`)
    } catch (error: any) {
      console.error("Create test admin error:", error)
      setError(`Error: ${error.message || "Unknown error"}`)
    } finally {
      setLoading(false)
    }
  }

  const handleDirectLogin = async () => {
    setLoading(true)
    setError("")
    setResult("")

    try {
      const response = await fetch("/api/auth/direct-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "obsadmin@mydomainliving.co.za" }),
        credentials: "include",
      })

      const data = await response.json()
      setResult(`Direct login: ${JSON.stringify(data)}`)
    } catch (error: any) {
      console.error("Direct login error:", error)
      setError(`Error: ${error.message || "Unknown error"}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <h1 className="text-2xl font-bold mb-6">Admin Login Test</h1>

      {error && (
        <Alert className="mb-6 bg-red-900/20 border-red-600/50 text-red-200">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="whitespace-pre-wrap">{error}</AlertDescription>
        </Alert>
      )}

      {result && (
        <Alert className="mb-6 bg-green-900/20 border-green-600/50 text-green-200">
          <AlertDescription className="whitespace-pre-wrap">{result}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 mb-8">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-gray-800 border-gray-700"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-gray-800 border-gray-700"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <Button 
          onClick={handleLogin} 
          disabled={loading} 
          className="bg-red-600 hover:bg-red-700"
        >
          Test Login
        </Button>
        
        <Button 
          onClick={handleCreateTestAdmin} 
          disabled={loading} 
          className="bg-blue-600 hover:bg-blue-700"
        >
          Create Test Admin
        </Button>
        
        <Button 
          onClick={handleDirectLogin} 
          disabled={loading} 
          className="bg-green-600 hover:bg-green-700"
        >
          Direct Login
        </Button>
      </div>
    </div>
  )
}
