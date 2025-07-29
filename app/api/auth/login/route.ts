import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase-admin-fixed"

const ADMIN_EMAILS = {
  "reztekportal@gmail.com": {
    name: "Main Admin",
    role: "main_admin",
    residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"],
    canAccessAll: true,
  },
  "obsadmin@mydomainliving.co.za": {
    name: "Observatory Admin",
    role: "observatory_admin",
    residences: ["My Domain Observatory"],
    canAccessAll: false,
  },
  "saltadmin@mydomainliving.co.za": {
    name: "Salt River Admin",
    role: "salt_river_admin",
    residences: ["My Domain Salt River"],
    canAccessAll: false,
  },
  "rentals@newgroundsliving.co.za": {
    name: "Newground Admin",
    role: "newground_admin",
    residences: ["Newground Living"],
    canAccessAll: false,
  },
}

export async function POST(request: NextRequest) {
  try {
    const { idToken } = await request.json()

    if (!idToken) {
      console.log("No ID token provided")
      return NextResponse.json({ error: "No ID token provided" }, { status: 400 })
    }

    // Verify the ID token
    console.log(`Verifying ID token for admin login`)
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    console.log(`Token verified, email: ${decodedToken.email}, uid: ${decodedToken.uid}`)

    // Check if user email is in admin emails list
    const userEmail = decodedToken.email?.toLowerCase()
    console.log(`Checking if ${userEmail} is in admin list`)
    
    if (!userEmail) {
      console.log(`No email found in token`)
      return NextResponse.json({ error: "No email associated with account" }, { status: 403 })
    }
    
    if (!ADMIN_EMAILS[userEmail as keyof typeof ADMIN_EMAILS]) {
      console.log(`Email ${userEmail} not in admin list`)
      return NextResponse.json({ error: "Not authorized as admin" }, { status: 403 })
    }
    
    console.log(`User ${userEmail} is an authorized admin`)

    // Create admin document if it doesn't exist
    const adminConfig = ADMIN_EMAILS[userEmail as keyof typeof ADMIN_EMAILS]
    const adminRef = adminDb.collection("admins").doc(decodedToken.uid)

    try {
      await adminRef.set(
        {
          email: userEmail,
          name: adminConfig.name,
          role: adminConfig.role,
          residences: adminConfig.residences,
          canAccessAll: adminConfig.canAccessAll,
          createdAt: new Date(),
          lastLogin: new Date(),
        },
        { merge: true },
      )
      console.log(`Admin document created/updated for ${userEmail}`)
    } catch (error) {
      console.error("Error creating admin document:", error)
      // Continue even if document creation fails
    }

    // Create session cookie
    const expiresIn = 60 * 60 * 24 * 5 * 1000 // 5 days
    console.log(`Creating session cookie with expiration: ${expiresIn}ms`)
    const sessionCookie = await adminAuth.createSessionCookie(idToken, { expiresIn })
    console.log(`Session cookie created successfully`)

    // Set the session cookie using the Response object directly
    const response = NextResponse.json({ success: true })
    
    response.cookies.set({
      name: "session",
      value: sessionCookie,
      maxAge: expiresIn / 1000, // Convert milliseconds to seconds
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    })
    
    console.log(`Session cookie set in response`)
    return response

  } catch (error: any) {
    console.error("Error creating session:", error)
    console.error("Error details:", error.message, error.code)
    return NextResponse.json({ 
      error: "Failed to create session", 
      message: error.message || "Unknown error",
      code: error.code || "unknown"
    }, { status: 500 })
  }
}
