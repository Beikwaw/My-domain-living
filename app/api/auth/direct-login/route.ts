import { cookies } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { adminDb } from "@/lib/firebase-admin-fixed"

export async function POST(request: NextRequest) {
  try {
    console.log("Direct login API route called");
    
    // Parse the request body
    const body = await request.json().catch(err => {
      console.error("Error parsing request body:", err);
      return null;
    });
    
    if (!body || !body.email) {
      console.error("No email provided in request body");
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }
    
    const { email, password } = body;
    
    // Check if email is in the allowed admin list
    const ADMIN_EMAILS = [
      "obsadmin@mydomainliving.co.za",
      "saltadmin@mydomainliving.co.za",
      "rentals@newgroundsliving.co.za",
      "reztekportal@gmail.com"
    ];
    
    // Admin passwords - in production these should be properly hashed and stored securely
    const ADMIN_PASSWORDS = {
      "obsadmin@mydomainliving.co.za": "Obs*manage25",
      "saltadmin@mydomainliving.co.za": "SaltM@nage25",
      "rentals@newgroundsliving.co.za": "Rentals#25ng",
      "reztekportal@gmail.com": "Test123!"
    };
    
    if (!ADMIN_EMAILS.includes(email)) {
      console.error("Unauthorized access attempt with email:", email);
      return NextResponse.json({ error: "Unauthorized. Admin access only." }, { status: 403 });
    }
    
    // Verify password
    if (password !== ADMIN_PASSWORDS[email as keyof typeof ADMIN_PASSWORDS]) {
      console.error("Invalid password attempt for email:", email);
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }
    
    console.log("Creating direct admin session for:", email);
    
    // Create a comprehensive session object with admin info matching Firestore data
    const adminRoles = {
      "obsadmin@mydomainliving.co.za": {
        name: "MDO",
        role: "MDO Admin",
        residences: ["My Domain Observatory"],
        canAccessAll: false,
      },
      "saltadmin@mydomainliving.co.za": {
        name: "MDS",
        role: "MDS Admin",
        residences: ["My Domain Salt River"],
        canAccessAll: false,
      },
      "rentals@newgroundsliving.co.za": {
        name: "MDW",
        role: "MDW Admin",
        residences: ["Newground Living"],
        canAccessAll: false,
      },
      "reztekportal@gmail.com": {
        name: "Admin",
        role: "Main Admin",
        residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"],
        canAccessAll: true,
      }
    };
    
    const adminInfo = adminRoles[email as keyof typeof adminRoles] || {
      name: "Admin",
      role: "admin",
      residences: [],
      canAccessAll: false
    };
    
    // Create session data with admin claims
    const sessionData = {
      email: email,
      uid: `admin-${Date.now()}`,
      name: adminInfo.name,
      role: "admin",
      admin: true,
      adminRole: adminInfo.role,
      residences: adminInfo.residences,
      canAccessAll: adminInfo.canAccessAll,
      timestamp: Date.now(),
      isDirectLogin: true
    };
    
    // Create the response
    const response = NextResponse.json({ success: true }, { status: 200 });
    
    // Set the session cookie (5 days expiration)
    const expiresIn = 60 * 60 * 24 * 5; // 5 days in seconds
    response.cookies.set("session", JSON.stringify(sessionData), {
      maxAge: expiresIn,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
    });
    
    // Also store admin data in Firestore for reference
    try {
      await adminDb.collection("admins").doc(sessionData.uid).set({
        email: sessionData.email,
        name: sessionData.name,
        role: sessionData.adminRole,
        createdAt: "", // Match existing format in Firestore
        lastLogin: new Date().toISOString()
      });
      console.log(`Admin data stored in Firestore for ${sessionData.email}`);
    } catch (error) {
      console.error("Error storing admin data in Firestore:", error);
      // Continue anyway as this is not critical
    }
    
    console.log("Direct admin session created successfully");
    return response;
  } catch (error: any) {
    console.error("Error in direct login API route:", error);
    return NextResponse.json(
      { error: `Authentication failed: ${error.message || "Unknown error"}` }, 
      { status: 500 }
    );
  }
}
