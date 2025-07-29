import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase-admin-fixed"

// This is a special bypass route for admin access
export async function GET(request: NextRequest) {
  try {
    console.log("Admin bypass route called")
    
    // Create admin session data for Observatory admin
    const adminData = {
      email: "obsadmin@mydomainliving.co.za",
      uid: `admin-${Date.now()}`,
      name: "MDO",
      role: "admin",
      admin: true,
      adminRole: "MDO Admin",
      residences: ["My Domain Observatory"],
      canAccessAll: false,
      timestamp: Date.now(),
      isDirectLogin: true
    }
    
    // Create the response with redirect to dashboard
    const response = NextResponse.redirect(new URL("/admin/dashboard", request.url))
    
    // Set the session cookie (5 days expiration)
    const expiresIn = 60 * 60 * 24 * 5 // 5 days in seconds
    response.cookies.set("session", JSON.stringify(adminData), {
      maxAge: expiresIn,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
    })
    
    // Also store admin data in Firestore for reference
    try {
      await adminDb.collection("admins").doc(adminData.uid).set({
        email: adminData.email,
        name: adminData.name,
        role: adminData.adminRole,
        createdAt: "", // Match existing format in Firestore
        lastLogin: new Date().toISOString()
      })
      console.log(`Admin data stored in Firestore for ${adminData.email}`)
    } catch (error) {
      console.error("Error storing admin data in Firestore:", error)
      // Continue anyway as this is not critical
    }
    
    console.log("Admin bypass session created successfully")
    return response
  } catch (error: any) {
    console.error("Error in admin bypass route:", error)
    return NextResponse.json(
      { error: `Authentication failed: ${error.message || "Unknown error"}` }, 
      { status: 500 }
    )
  }
}
