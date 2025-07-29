import { NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase-admin-fixed"

// This is a development-only API route to create test admin users
// It should be removed or secured in production

export async function POST(request: NextRequest) {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Not available in production" }, { status: 403 })
    }

    const { email, password, role } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
    }

    console.log(`Creating test admin user: ${email}`)

    // Check if user already exists
    try {
      const userRecord = await adminAuth.getUserByEmail(email)
      console.log(`User already exists with UID: ${userRecord.uid}`)
      
      // Update user custom claims if needed
      await adminAuth.setCustomUserClaims(userRecord.uid, { admin: true, role: role || 'admin' })
      
      return NextResponse.json({ 
        success: true, 
        message: "User already exists, updated admin claims",
        uid: userRecord.uid
      })
    } catch (error) {
      // User doesn't exist, create a new one
      console.log(`Creating new user with email: ${email}`)
      
      const userRecord = await adminAuth.createUser({
        email: email,
        password: password,
        emailVerified: true,
      })
      
      console.log(`Created new user with UID: ${userRecord.uid}`)
      
      // Set custom claims
      await adminAuth.setCustomUserClaims(userRecord.uid, { admin: true, role: role || 'admin' })
      
      // Create admin document in Firestore
      const adminConfig = getAdminConfig(email.toLowerCase())
      
      if (adminConfig) {
        await adminDb.collection("admins").doc(userRecord.uid).set({
          email: email.toLowerCase(),
          name: adminConfig.name,
          role: adminConfig.role,
          residences: adminConfig.residences,
          canAccessAll: adminConfig.canAccessAll,
          createdAt: new Date(),
          lastLogin: new Date(),
        })
      }
      
      return NextResponse.json({ 
        success: true, 
        message: "Created new admin user",
        uid: userRecord.uid
      })
    }
  } catch (error: any) {
    console.error("Error creating test admin:", error)
    return NextResponse.json({ 
      error: "Failed to create test admin", 
      message: error.message || "Unknown error",
      code: error.code || "unknown"
    }, { status: 500 })
  }
}

// Helper function to get admin config based on email
function getAdminConfig(email: string) {
  switch (email) {
    case "reztekportal@gmail.com":
      return {
        name: "Main Admin",
        role: "main_admin",
        residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"],
        canAccessAll: true,
      }
    case "obsadmin@mydomainliving.co.za":
      return {
        name: "Observatory Admin",
        role: "observatory_admin",
        residences: ["My Domain Observatory"],
        canAccessAll: false,
      }
    case "saltadmin@mydomainliving.co.za":
      return {
        name: "Salt River Admin",
        role: "salt_river_admin",
        residences: ["My Domain Salt River"],
        canAccessAll: false,
      }
    case "rentals@newgroundsliving.co.za":
      return {
        name: "Newground Admin",
        role: "newground_admin",
        residences: ["Newground Living"],
        canAccessAll: false,
      }
    default:
      // For test users not in the predefined list
      return {
        name: "Test Admin",
        role: "test_admin",
        residences: ["Test Residence"],
        canAccessAll: false,
      }
  }
}
