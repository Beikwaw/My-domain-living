import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function middleware(request: NextRequest) {
  // Only protect /admin routes except /admin/login
  if (request.nextUrl.pathname.startsWith("/admin") && request.nextUrl.pathname !== "/admin/login") {
    // Check for session cookie
    const session = request.cookies.get("session")?.value
    if (!session) {
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }

    try {
      // First check if this is a direct admin session
      try {
        // Try to decode as a direct admin session
        // First try parsing as JSON directly (our new format)
        let sessionData;
        try {
          sessionData = JSON.parse(session);
        } catch (e) {
          // If that fails, try the old base64 format
          try {
            sessionData = JSON.parse(Buffer.from(session, "base64").toString());
          } catch (e2) {
            console.error("Failed to parse session data");
            throw new Error("Invalid session format");
          }
        }

        // Check if it's a valid admin session
        const ADMIN_EMAILS = [
          "obsadmin@mydomainliving.co.za",
          "saltadmin@mydomainliving.co.za",
          "rentals@newgroundsliving.co.za",
          "reztekportal@gmail.com"
        ];
        
        if (
          ADMIN_EMAILS.includes(sessionData.email) &&
          (sessionData.role === "admin" || sessionData.admin === true) &&
          // Session not expired (5 days)
          sessionData.timestamp > Date.now() - 5 * 24 * 60 * 60 * 1000
        ) {
          console.log("Valid direct admin session found for:", sessionData.email);
          return NextResponse.next();
        }
      } catch (error) {
        // Not a direct admin session, continue with normal verification
        console.log("Not a direct admin session, continuing with normal verification")
      }

      // Verify the session using our API route
      const response = await fetch(`${request.nextUrl.origin}/api/auth/verify-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ session }),
      })

      if (!response.ok) {
        console.error("Session verification failed with status:", response.status)
        return NextResponse.redirect(new URL("/admin/login", request.url))
      }

      const data = await response.json()

      if (!data.isAdmin) {
        console.error("User is not an admin")
        return NextResponse.redirect(new URL("/", request.url))
      }

      return NextResponse.next()
    } catch (error) {
      console.error("Error in middleware:", error)
      return NextResponse.redirect(new URL("/admin/login", request.url))
    }
  }

  // Allow all tenant routes without authentication
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*"],
}
