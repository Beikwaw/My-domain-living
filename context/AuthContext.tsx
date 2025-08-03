"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { onAuthStateChanged, User } from "firebase/auth"
import { auth, db } from "@/lib/firebase"
import { doc, getDoc } from "firebase/firestore"

// Define admin roles and their permissions
export const ADMIN_ROLES = {
  MAIN: "main", // Super admin - all residences
  MDO: "mdo",   // Observatory admin
  MDS: "mds",   // Salt River admin  
  MDW: "mdw",   // Newground admin
} as const

export const ROLE_PERMISSIONS = {
  [ADMIN_ROLES.MAIN]: {
    name: "Main Admin",
    residences: ["My Domain Observatory", "My Domain Salt River", "Newground Living"] as string[],
    canAccessAll: true,
  },
  [ADMIN_ROLES.MDO]: {
    name: "Observatory Admin", 
    residences: ["My Domain Observatory"] as string[],
    canAccessAll: false,
  },
  [ADMIN_ROLES.MDS]: {
    name: "Salt River Admin",
    residences: ["My Domain Salt River"] as string[], 
    canAccessAll: false,
  },
  [ADMIN_ROLES.MDW]: {
    name: "Newground Admin",
    residences: ["Newground Living"] as string[],
    canAccessAll: false,
  },
} as const

// Map admin emails to their roles
export const ADMIN_EMAILS = {
  "reztekportal@gmail.com": ADMIN_ROLES.MAIN,
  "obsadmin@mydomainliving.co.za": ADMIN_ROLES.MDO,
  "saltadmin@mydomainliving.co.za": ADMIN_ROLES.MDS,
  "rentals@newgroundsliving.co.za": ADMIN_ROLES.MDW,
} as const

export interface AdminData {
  email: string
  role: string
  name: string
  residences: string[]
  canAccessAll: boolean
}

export interface TenantData {
  id: string
  name: string
  surname: string
  email: string
  contactNumber: string
  roomNumber: string
  residence: string
  tenantCode: string
}

interface AuthContextType {
  currentUser: User | null
  loading: boolean
  isAdmin: boolean
  isTenant: boolean
  adminData: AdminData | null
  tenantData: TenantData | null
  userRole: 'admin' | 'tenant' | null
  canAccessResidence: (residence: string) => boolean
  getAccessibleResidences: () => string[]
}

const AuthContext = createContext<AuthContextType>({
  currentUser: null,
  loading: true,
  isAdmin: false,
  isTenant: false,
  adminData: null,
  tenantData: null,
  userRole: null,
  canAccessResidence: () => false,
  getAccessibleResidences: () => [],
})

export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isTenant, setIsTenant] = useState(false)
  const [adminData, setAdminData] = useState<AdminData | null>(null)
  const [tenantData, setTenantData] = useState<TenantData | null>(null)
  const [userRole, setUserRole] = useState<'admin' | 'tenant' | null>(null)

  // Helper function to check if user can access a specific residence
  const canAccessResidence = (residence: string): boolean => {
    if (!adminData) return false
    if (adminData.canAccessAll) return true
    return adminData.residences.includes(residence)
  }

  // Helper function to get all accessible residences for current user
  const getAccessibleResidences = (): string[] => {
    if (!adminData) return []
    return adminData.residences
  }

  // Check if email is an admin email and get role
  const getAdminRole = (email: string): string | null => {
    const normalizedEmail = email.toLowerCase()
    return ADMIN_EMAILS[normalizedEmail as keyof typeof ADMIN_EMAILS] || null
  }

  // Get admin data based on role
  const getAdminDataByRole = (email: string, role: string): AdminData => {
    const permissions = ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS]
    return {
      email: email.toLowerCase(),
      role,
      name: permissions.name,
      residences: permissions.residences,
      canAccessAll: permissions.canAccessAll,
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true)
      
      if (user && user.email) {
        setCurrentUser(user)
        
        // Check if user is an admin
        const adminRole = getAdminRole(user.email)
        
        if (adminRole) {
          // User is an admin
          const adminInfo = getAdminDataByRole(user.email, adminRole)
          setIsAdmin(true)
          setIsTenant(false)
          setAdminData(adminInfo)
          setTenantData(null)
          setUserRole('admin')
          
          console.log(`Admin authenticated: ${adminInfo.name} (${adminInfo.role})`)
          console.log(`Accessible residences:`, adminInfo.residences)
        } else {
          // Check if user is a tenant
          try {
            const tenantDoc = await getDoc(doc(db, "tenants", user.uid))
            
            if (tenantDoc.exists()) {
              const tenantInfo = tenantDoc.data() as TenantData
              setIsTenant(true)
              setIsAdmin(false)
              setTenantData(tenantInfo)
              setAdminData(null)
              setUserRole('tenant')
              
              console.log(`Tenant authenticated: ${tenantInfo.name} ${tenantInfo.surname}`)
              console.log(`Residence: ${tenantInfo.residence}`)
            } else {
              // User exists but is neither admin nor tenant
              console.log(`User ${user.email} is not authorized as admin or tenant`)
              setIsAdmin(false)
              setIsTenant(false)
              setAdminData(null)
              setTenantData(null)
              setUserRole(null)
            }
          } catch (error) {
            console.error("Error checking tenant status:", error)
            setIsAdmin(false)
            setIsTenant(false)
            setAdminData(null)
            setTenantData(null)
            setUserRole(null)
          }
        }
      } else {
        // No user signed in
        setCurrentUser(null)
        setIsAdmin(false)
        setIsTenant(false)
        setAdminData(null)
        setTenantData(null)
        setUserRole(null)
      }
      
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        isAdmin,
        isTenant,
        adminData,
        tenantData,
        userRole,
        canAccessResidence,
        getAccessibleResidences,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
