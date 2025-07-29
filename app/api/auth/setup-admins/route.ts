import { NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase-admin-fixed"

// Admin credentials
const ADMIN_CREDENTIALS = [
  {
    email: "obsadmin@mydomainliving.co.za",
    password: "Obs*manage25",
    name: "Observatory Admin",
    role: "observatory_admin",
    residences: ["My Domain Observatory"],
    canAccessAll: false,
  },
  {
    email: "saltadmin@mydomainliving.co.za",
    password: "SaltM@nage25",
    name: "Salt River Admin",
    role: "salt_river_admin",
    residences: ["My Domain Salt River"],
    canAccessAll: false,
  },
  {
    email: "rentals@newgroundsliving.co.za",
    password: "Rentals#25ng",
    name: "Newground Admin",
    role: "newground_admin",
    residences: ["Newground Living"],
    canAccessAll: false,
  },
  {
    email: "reztekportal@gmail.com",
    password: "Test123!",
    name: "Main Admin",
    role: "main_admin",
    residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"],
    canAccessAll: true,
  }
]

// This is a development-only API route to set up admin users
// It should be removed or secured in production
export async function GET(request: NextRequest) {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Not available in production" }, { status: 403 })
    }

    const results = []

    // Process each admin
    for (const admin of ADMIN_CREDENTIALS) {
      try {
        // Check if user already exists
        let userRecord
        try {
          userRecord = await adminAuth.getUserByEmail(admin.email)
          console.log(`User ${admin.email} already exists with UID: ${userRecord.uid}`)
          
          // Update password if needed
          try {
            await adminAuth.updateUser(userRecord.uid, {
              password: admin.password,
              emailVerified: true
            })
            console.log(`Updated password for ${admin.email}`)
          } catch (error) {
            console.error(`Error updating password for ${admin.email}:`, error)
          }
        } catch (error) {
          // User doesn't exist, create a new one
          console.log(`Creating new user with email: ${admin.email}`)
          
          userRecord = await adminAuth.createUser({
            email: admin.email,
            password: admin.password,
            emailVerified: true,
          })
          
          console.log(`Created new user with UID: ${userRecord.uid}`)
        }
        
        // Set custom claims
        await adminAuth.setCustomUserClaims(userRecord.uid, { 
          admin: true, 
          role: admin.role,
          residences: admin.residences,
          canAccessAll: admin.canAccessAll
        })
        console.log(`Set custom claims for ${admin.email}`)
        
        // Create or update admin document in Firestore
        await adminDb.collection("admins").doc(userRecord.uid).set({
          email: admin.email.toLowerCase(),
          name: admin.name,
          role: admin.role,
          residences: admin.residences,
          canAccessAll: admin.canAccessAll,
          createdAt: new Date(),
          lastLogin: new Date(),
        }, { merge: true })
        console.log(`Updated Firestore document for ${admin.email}`)
        
        results.push({
          email: admin.email,
          uid: userRecord.uid,
          status: "success"
        })
      } catch (error: any) {
        console.error(`Error processing admin ${admin.email}:`, error)
        results.push({
          email: admin.email,
          status: "error",
          error: error.message || "Unknown error"
        })
      }
    }
    
    return NextResponse.json({ 
      success: true, 
      message: "Admin setup complete",
      results
    })
  } catch (error: any) {
    console.error("Error setting up admins:", error)
    return NextResponse.json({ 
      error: "Failed to set up admins", 
      message: error.message || "Unknown error",
      code: error.code || "unknown"
    }, { status: 500 })
  }
}
