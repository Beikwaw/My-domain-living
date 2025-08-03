import { auth } from "./firebase"

// Define admin roles and their permissions - Updated to match new role structure
export const ADMIN_ROLES = {
  MAIN: "main", // Super admin - all residences  
  MDO: "mdo",   // Observatory admin
  MDS: "mds",   // Salt River admin
  MDW: "mdw",   // Newground admin
} as const

// Map residence names to admin emails and permissions - Updated role structure
export const ADMIN_EMAILS = {
  "reztekportal@gmail.com": {
    role: ADMIN_ROLES.MAIN,
    name: "Main Admin",
    residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"],
    canAccessAll: true,
  },
  "obsadmin@mydomainliving.co.za": {
    role: ADMIN_ROLES.MDO,
    name: "Observatory Admin",
    residences: ["My Domain Observatory"],
    canAccessAll: false,
  },
  "saltadmin@mydomainliving.co.za": {
    role: ADMIN_ROLES.MDS,
    name: "Salt River Admin",
    residences: ["My Domain Salt River"],
    canAccessAll: false,
  },
  "rentals@newgroundsliving.co.za": {
    role: ADMIN_ROLES.MDW,
    name: "Newground Admin",
    residences: ["Newground Living"],
    canAccessAll: false,
  },
} as const

// Map residence selections to admin emails for notification purposes - Updated
export const RESIDENCE_TO_ADMIN = {
  "My Domain Observatory": "obsadmin@mydomainliving.co.za", // MDO role
  "My Domain Salt River": "saltadmin@mydomainliving.co.za", // MDS role
  "Newground Living": "rentals@newgroundsliving.co.za",     // MDW role
} as const

// Map residence to role codes for easy reference
export const RESIDENCE_TO_ROLE = {
  "My Domain Observatory": ADMIN_ROLES.MDO,
  "My Domain Salt River": ADMIN_ROLES.MDS, 
  "Newground Living": ADMIN_ROLES.MDW,
} as const

// Check if a user is an admin based on email (no database operations)
export async function isAdmin(userId: string): Promise<boolean> {
  try {
    if (!userId) return false

    const user = auth.currentUser
    if (!user || !user.email) return false

    // Check if the user's email is in the admin emails list
    const adminConfig = ADMIN_EMAILS[user.email.toLowerCase() as keyof typeof ADMIN_EMAILS]
    return !!adminConfig
  } catch (error) {
    console.error("Error checking admin status:", error)
    return false
  }
}

// Get admin data based on email (no database operations)
export async function getAdminData(userId: string) {
  try {
    if (!userId) return null

    const user = auth.currentUser
    if (!user || !user.email) return null

    // Check if the user's email is in the admin emails list
    const adminConfig = ADMIN_EMAILS[user.email.toLowerCase() as keyof typeof ADMIN_EMAILS]

    if (adminConfig) {
      return {
        email: user.email.toLowerCase(),
        name: adminConfig.name,
        role: adminConfig.role,
        residences: adminConfig.residences,
        canAccessAll: adminConfig.canAccessAll,
      }
    }

    return null
  } catch (error) {
    console.error("Error getting admin data:", error)
    return null
  }
}

// Check if admin can access requests from a specific residence
export function canAccessResidence(adminData: any, residence: string): boolean {
  if (!adminData) return false

  // Main admin can access all residences
  if (adminData.canAccessAll) return true

  // Check if residence is in admin's allowed residences
  return adminData.residences?.includes(residence) || false
}

// Get filtered residences based on admin role
export function getAdminResidences(adminData: any): string[] {
  if (!adminData) return []

  if (adminData.canAccessAll) {
    return ["My Domain Observatory", "My Domain Salt River", "Newground Living"]
  }

  return adminData.residences || []
}

// Get the responsible admin email for a residence
export function getAdminForResidence(residence: string): string | null {
  return RESIDENCE_TO_ADMIN[residence as keyof typeof RESIDENCE_TO_ADMIN] || null
}

// Get all admin emails for a residence (including main admin)
export function getAllAdminsForResidence(residence: string): string[] {
  const admins = []

  // Always include main admin
  admins.push("reztekportal@gmail.com")

  // Add residence-specific admin
  const residenceAdmin = getAdminForResidence(residence)
  if (residenceAdmin) {
    admins.push(residenceAdmin)
  }

  return admins
}
