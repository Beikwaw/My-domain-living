import { cookies } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import { adminAuth, adminDb } from "@/lib/firebase-admin-fixed"

const ADMIN_EMAILS = [
  "reztekportal@gmail.com",
  "obsadmin@mydomainliving.co.za",
  "saltadmin@mydomainliving.co.za",
  "rentals@newgroundsliving.co.za",
]

// Define a type for adminInfo
interface AdminInfo {
  name: string;
  email: string;
  role: string;
  residences: string[];
  canAccessAll: boolean;
}

export async function GET(request: NextRequest) {
  try {
    console.log("Checking admin status")
    
    // Get the session cookie - must await cookies() in Next.js 13+
    const cookiesStore = await cookies();
    const sessionCookie = cookiesStore.get("session");
    const session = sessionCookie?.value || ""
    
    console.log(`Session cookie found: ${!!session}`)

    if (!session) {
      console.log("No session cookie found")
      return NextResponse.json({ isAdmin: false }, { status: 401 })
    }

    // First try to parse the session as JSON (for direct login)
    let decodedClaims: any = null;
    try {
      // Try to parse as direct login session
      const parsedSession = JSON.parse(session);
      
      if (parsedSession && parsedSession.isDirectLogin && parsedSession.email) {
        console.log("Direct login session detected");
        decodedClaims = parsedSession;
      }
    } catch (e) {
      // Not a JSON session, continue with Firebase verification
      console.log("Not a direct login session, trying Firebase verification");
    }
    
    // If not a direct login session, verify with Firebase
    if (!decodedClaims) {
      try {
        console.log("Verifying session cookie with Firebase")
        decodedClaims = await adminAuth.verifySessionCookie(session, true)
        console.log(`Firebase session verified for user: ${decodedClaims.uid}, email: ${decodedClaims.email}`)
      } catch (verifyError) {
        console.error("Error verifying Firebase session:", verifyError)
        return NextResponse.json({ isAdmin: false, error: "Invalid session" }, { status: 401 })
      }
    }

    // Check if user email is in admin emails list
    if (decodedClaims.email && ADMIN_EMAILS.includes(decodedClaims.email.toLowerCase())) {
      console.log(`User ${decodedClaims.email} is in admin list`)
      
      // Check if admin document exists, if not create it
      const adminRef = adminDb.collection("admins").doc(decodedClaims.uid)
      const adminDoc = await adminRef.get()

      let adminConfig = getAdminConfig(decodedClaims.email.toLowerCase())
      let adminInfo: AdminInfo = {
        name: adminConfig?.name || "Admin",
        email: decodedClaims.email.toLowerCase(),
        role: adminConfig?.role || "admin",
        residences: adminConfig?.residences || [],
        canAccessAll: adminConfig?.canAccessAll || false,
      }
      if (!adminDoc.exists) {
        console.log(`Creating admin document for user: ${decodedClaims.uid}`)
        if (adminConfig) {
          await adminRef.set({
            email: decodedClaims.email.toLowerCase(),
            name: adminConfig.name,
            role: adminConfig.role,
            residences: adminConfig.residences,
            canAccessAll: adminConfig.canAccessAll,
            createdAt: new Date(),
            lastLogin: new Date(),
          })
        }
      } else {
        console.log(`Updating last login for admin: ${decodedClaims.uid}`)
        // Update last login time
        await adminRef.update({
          lastLogin: new Date(),
        })
        // Use config from Firestore if available
        const docData = adminDoc.data()
        if (docData) {
          adminInfo = {
            name: docData.name || adminInfo.name,
            email: docData.email || adminInfo.email,
            role: docData.role || adminInfo.role,
            residences: docData.residences || adminInfo.residences,
            canAccessAll: docData.canAccessAll ?? adminInfo.canAccessAll,
          }
        }
      }

      return NextResponse.json({ isAdmin: true, adminInfo })
    }

    console.log(`User ${decodedClaims.email} is not in admin list`)
    return NextResponse.json({ isAdmin: false }, { status: 403 })
  } catch (error) {
    console.error("Error checking admin status:", error)
    return NextResponse.json({ isAdmin: false, error: "Failed to verify session" }, { status: 500 })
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
      return null
  }
}
