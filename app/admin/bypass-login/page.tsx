"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

export default function AdminBypassLogin() {
  const router = useRouter()
  const [status, setStatus] = useState("Initializing admin session...")

  useEffect(() => {
    const createAdminSession = async () => {
      try {
        setStatus("Creating admin session...")
        
        // Use the direct login API with hardcoded admin credentials
        const response = await fetch("/api/auth/direct-login", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ 
            email: "obsadmin@mydomainliving.co.za", 
            password: "Obs*manage25" 
          }),
          credentials: "include",
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.error || "Failed to create admin session")
        }

        setStatus("Admin session created, redirecting to dashboard...")
        
        // Wait a moment before redirecting
        setTimeout(() => {
          window.location.href = "/admin/dashboard"
        }, 1000)
      } catch (error: any) {
        setStatus(`Error: ${error.message || "Unknown error"}`)
      }
    }

    createAdminSession()
  }, [router])

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-4">
      <Loader2 className="h-8 w-8 animate-spin mb-4" />
      <h1 className="text-xl font-bold mb-2">Admin Access</h1>
      <p className="text-gray-400">{status}</p>
    </div>
  )
}
