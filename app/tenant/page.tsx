"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function TenantPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect directly to the request form
    router.replace("/tenant/request")
  }, [router])

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading maintenance request form...</p>
      </div>
    </div>
  )
}
