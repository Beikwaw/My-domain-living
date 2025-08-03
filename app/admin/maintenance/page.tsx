"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { auth, db } from "@/lib/firebase"
import { collection, query, orderBy, onSnapshot, updateDoc, doc, Timestamp, where } from "firebase/firestore"
import { onAuthStateChanged } from "firebase/auth"
import AdminHeader from "@/components/admin/admin-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "@/hooks/use-toast"
import {
  Search,
  Filter,
  Eye,
  CheckCircle,
  Clock,
  AlertTriangle,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Home,
  User,
  Building,
} from "lucide-react"
import { isAdmin, getAdminData, getAdminResidences } from "@/lib/admin-utils"
import { sendCompletionEmail } from "@/lib/email-service"

export default function AdminMaintenancePage() {
  const router = useRouter()
  const [adminData, setAdminData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [requests, setRequests] = useState<any[]>([])
  const [filteredRequests, setFilteredRequests] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [residenceFilter, setResidenceFilter] = useState("all")
  const [urgencyFilter, setUrgencyFilter] = useState("all")
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [actionType, setActionType] = useState<"confirm" | "complete" | "">("")
  const [updatingStatus, setUpdatingStatus] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const adminStatus = await isAdmin(user.uid)

          if (adminStatus) {
            const data = await getAdminData(user.uid)
            setAdminData(data || { name: "Admin", email: user.email })
          } else {
            router.push("/admin/login")
          }
        } catch (error) {
          console.error("Error checking admin status:", error)
          router.push("/admin/login")
        }
      } else {
        router.push("/admin/login")
      }

      setLoading(false)
    })

    return () => unsubscribe()
  }, [router])

  useEffect(() => {
    if (!adminData) return

    // Create query based on admin permissions
    let requestQuery

    if (adminData.canAccessAll) {
      // Main admin can see all requests
      console.log("Main admin - fetching all requests")
      requestQuery = query(collection(db, "maintenanceRequests"), orderBy("submittedAt", "desc"))
    } else {
      // Residence-specific admin can only see their residence requests
      const allowedResidences = getAdminResidences(adminData)
      console.log("Residence admin - allowed residences:", allowedResidences)

      if (allowedResidences.length > 0) {
        // Use 'in' query for multiple residences or 'where' for single residence
        if (allowedResidences.length === 1) {
          requestQuery = query(
            collection(db, "maintenanceRequests"),
            where("residence", "==", allowedResidences[0]),
            orderBy("submittedAt", "desc"),
          )
        } else {
          requestQuery = query(
            collection(db, "maintenanceRequests"),
            where("residence", "in", allowedResidences),
            orderBy("submittedAt", "desc"),
          )
        }
      } else {
        console.log("No allowed residences found")
        setRequests([])
        setFilteredRequests([])
        return
      }
    }

    const unsubscribe = onSnapshot(requestQuery, (snapshot) => {
      const requestsData = snapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          residence: data.residence || "", // Ensure residence is always defined
          submittedAt: data.submittedAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || data.submittedAt?.toDate() || new Date(),
        }
      })

      console.log("Fetched requests:", requestsData.length)
      console.log(
        "Sample request residences:",
        requestsData.slice(0, 3).map((r) => r.residence),
      )

      // Additional filtering for residence-specific admins (double-check)
      let filteredData = requestsData
      if (!adminData.canAccessAll) {
        const allowedResidences = getAdminResidences(adminData)
        filteredData = requestsData.filter((request) => allowedResidences.includes(request.residence))
        console.log("After residence filtering:", filteredData.length)
      }

      setRequests(filteredData)
      setFilteredRequests(filteredData)
    })

    return () => unsubscribe()
  }, [adminData])

  useEffect(() => {
    let filtered = requests

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (request) =>
          request.tenantName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          request.tenantEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          request.issueTitle?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          request.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          request.id.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((request) => request.status === statusFilter)
    }

    // Apply residence filter (for main admin)
    if (residenceFilter !== "all" && adminData?.canAccessAll) {
      filtered = filtered.filter((request) => request.residence === residenceFilter)
    }

    // Apply urgency filter
    if (urgencyFilter !== "all") {
      filtered = filtered.filter((request) => request.urgencyLevel === urgencyFilter)
    }

    setFilteredRequests(filtered)
  }, [requests, searchTerm, statusFilter, residenceFilter, urgencyFilter, adminData])

  const handleLogout = async () => {
    try {
      await auth.signOut()
      router.push("/admin/login")
    } catch (error) {
      console.error("Error signing out:", error)
    }
  }

  const handleStatusUpdate = async (requestId: string, newStatus: string, request: any) => {
    try {
      setUpdatingStatus(true)

      await updateDoc(doc(db, "maintenanceRequests", requestId), {
        status: newStatus,
        updatedAt: Timestamp.now(),
      })

      // Send email notification if request is marked as completed
      if (newStatus === "Completed") {
        try {
          await sendCompletionEmail(
            request.tenantEmail,
            request.tenantName,
            request.issueTitle || "Maintenance Request",
            requestId,
          )

          toast({
            title: "Request Completed",
            description: "Request marked as completed and email notification sent to tenant.",
          })
        } catch (emailError) {
          console.error("Error sending completion email:", emailError)
          toast({
            title: "Request Completed",
            description: "Request marked as completed, but email notification failed to send.",
            variant: "destructive",
          })
        }
      } else {
        toast({
          title: "Status Updated",
          description: `Request status updated to ${newStatus}.`,
        })
      }

      setShowConfirmDialog(false)
      setSelectedRequest(null)
      setActionType("")
      setUpdatingStatus(false)
    } catch (error) {
      console.error("Error updating request status:", error)
      toast({
        title: "Error",
        description: "Failed to update request status.",
        variant: "destructive",
      })
      setUpdatingStatus(false)
    }
  }

  const openConfirmDialog = (request: any, action: "confirm" | "complete") => {
    setSelectedRequest(request)
    setActionType(action)
    setShowConfirmDialog(true)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-500/20 text-yellow-500 border-yellow-500/50"
      case "Confirmed":
        return "bg-blue-500/20 text-blue-500 border-blue-500/50"
      case "In Progress":
        return "bg-purple-500/20 text-purple-500 border-purple-500/50"
      case "Completed":
        return "bg-green-500/20 text-green-500 border-green-500/50"
      case "Cancelled":
        return "bg-red-500/20 text-red-500 border-red-500/50"
      default:
        return "bg-gray-500/20 text-gray-500 border-gray-500/50"
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "Low":
        return "bg-green-500/20 text-green-500 border-green-500/50"
      case "Medium":
        return "bg-yellow-500/20 text-yellow-500 border-yellow-500/50"
      case "High":
        return "bg-red-500/20 text-red-500 border-red-500/50"
      default:
        return "bg-gray-500/20 text-gray-500 border-gray-500/50"
    }
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-ZA", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const getResidenceStats = () => {
    const stats = {
      total: filteredRequests.length,
      pending: filteredRequests.filter((r) => r.status === "Pending").length,
      confirmed: filteredRequests.filter((r) => r.status === "Confirmed").length,
      inProgress: filteredRequests.filter((r) => r.status === "In Progress").length,
      completed: filteredRequests.filter((r) => r.status === "Completed").length,
      high: filteredRequests.filter((r) => r.urgencyLevel === "High").length,
    }
    return stats
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-4">Loading maintenance requests...</p>
        </div>
      </div>
    )
  }

  const allowedResidences = getAdminResidences(adminData)
  const stats = getResidenceStats()

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <AdminHeader adminData={adminData} onLogout={handleLogout} />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Header with RezTek Logo and Stats */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6">
          <div className="flex items-center gap-4">
            <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={120} height={70} />
            <div>
              <h1 className="text-3xl font-bold">Maintenance Requests</h1>
              <p className="text-gray-400 flex items-center">
                <Building className="h-4 w-4 mr-2" />
                {adminData?.canAccessAll ? "All Residences" : allowedResidences.join(", ")}
              </p>
              <p className="text-sm text-gray-500">
                Role: {adminData?.name} ({adminData?.email})
              </p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 text-center">
            <div className="bg-gray-800 p-3 rounded-lg">
              <p className="text-2xl font-bold text-white">{stats.total}</p>
              <p className="text-xs text-gray-400">Total</p>
            </div>
            <div className="bg-yellow-900/30 p-3 rounded-lg">
              <p className="text-2xl font-bold text-yellow-500">{stats.pending}</p>
              <p className="text-xs text-gray-400">Pending</p>
            </div>
            <div className="bg-blue-900/30 p-3 rounded-lg">
              <p className="text-2xl font-bold text-blue-500">{stats.confirmed}</p>
              <p className="text-xs text-gray-400">Confirmed</p>
            </div>
            <div className="bg-green-900/30 p-3 rounded-lg">
              <p className="text-2xl font-bold text-green-500">{stats.completed}</p>
              <p className="text-xs text-gray-400">Completed</p>
            </div>
            <div className="bg-red-900/30 p-3 rounded-lg">
              <p className="text-2xl font-bold text-red-500">{stats.high}</p>
              <p className="text-xs text-gray-400">High Priority</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="bg-gray-900 border-gray-800 text-white mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Filter className="mr-2 h-5 w-5" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search requests..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-gray-800 border-gray-700"
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Confirmed">Confirmed</SelectItem>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>

              {adminData?.canAccessAll && (
                <Select value={residenceFilter} onValueChange={setResidenceFilter}>
                  <SelectTrigger className="bg-gray-800 border-gray-700">
                    <SelectValue placeholder="Residence" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="all">All Residences</SelectItem>
                    <SelectItem value="My Domain Observatory">My Domain Observatory</SelectItem>
                    <SelectItem value="My Domain Salt River">My Domain Salt River</SelectItem>
                    <SelectItem value="Newground Living">Newground Living</SelectItem>
                  </SelectContent>
                </Select>
              )}

              <Select value={urgencyFilter} onValueChange={setUrgencyFilter}>
                <SelectTrigger className="bg-gray-800 border-gray-700">
                  <SelectValue placeholder="Urgency" />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="all">All Urgency</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("")
                  setStatusFilter("all")
                  setResidenceFilter("all")
                  setUrgencyFilter("all")
                }}
                className="bg-gray-800 hover:bg-gray-700 border-gray-700"
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Requests List */}
        <div className="space-y-4">
          {filteredRequests.length === 0 ? (
            <Card className="bg-gray-900 border-gray-800 text-white">
              <CardContent className="py-12 text-center">
                <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Requests Found</h3>
                <p className="text-gray-400">
                  {requests.length === 0
                    ? `No maintenance requests have been submitted for ${allowedResidences.join(", ")}.`
                    : "No requests match your current filters."}
                </p>
                {!adminData?.canAccessAll && (
                  <p className="text-sm text-gray-500 mt-2">
                    You can only view requests for: {allowedResidences.join(", ")}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            filteredRequests.map((request) => (
              <Card
                key={request.id}
                className="bg-gray-900 border-gray-800 text-white hover:bg-gray-800 transition-colors"
              >
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Request Info */}
                    <div className="lg:col-span-2">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-lg font-semibold mb-1">{request.issueTitle || "Maintenance Request"}</h3>
                          <p className="text-sm text-gray-400 font-mono">#{request.id.substring(0, 8)}</p>
                        </div>
                        <div className="flex gap-2">
                          <Badge className={getStatusColor(request.status)}>{request.status}</Badge>
                          <Badge className={getUrgencyColor(request.urgencyLevel)}>{request.urgencyLevel}</Badge>
                        </div>
                      </div>

                      <p className="text-gray-300 mb-4 line-clamp-2">{request.description}</p>

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-2 text-gray-400" />
                          <span>{request.issueLocation}</span>
                        </div>
                        <div className="flex items-center">
                          <Home className="h-4 w-4 mr-2 text-gray-400" />
                          <span className="font-medium text-red-400">{request.residence}</span>
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          <span>{formatDate(request.submittedAt)}</span>
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-2 text-gray-400" />
                          <span>{formatDate(request.updatedAt)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Tenant Info */}
                    <div>
                      <h4 className="font-medium mb-3 flex items-center">
                        <User className="h-4 w-4 mr-2" />
                        Tenant Details
                      </h4>
                      <div className="space-y-2 text-sm">
                        <p>
                          <strong>{request.tenantName}</strong>
                        </p>
                        <p className="text-gray-400">Room {request.roomNumber}</p>
                        <div className="flex items-center">
                          <Mail className="h-3 w-3 mr-2 text-gray-400" />
                          <span className="text-gray-300">{request.tenantEmail}</span>
                        </div>
                        <div className="flex items-center">
                          <Phone className="h-3 w-3 mr-2 text-gray-400" />
                          <span className="text-gray-300">{request.tenantPhone}</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2">
                      <Link href={`/admin/maintenance/${request.id}`}>
                        <Button variant="outline" className="w-full bg-gray-800 hover:bg-gray-700 border-gray-700">
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </Button>
                      </Link>

                      {request.status === "Pending" && (
                        <Button
                          onClick={() => openConfirmDialog(request, "confirm")}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Confirm Request
                        </Button>
                      )}

                      {(request.status === "Confirmed" || request.status === "In Progress") && (
                        <Button
                          onClick={() => openConfirmDialog(request, "complete")}
                          className="w-full bg-green-600 hover:bg-green-700"
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Mark Complete
                        </Button>
                      )}

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 bg-gray-800 hover:bg-gray-700 border-gray-700"
                          onClick={() => window.open(`tel:${request.tenantPhone}`)}
                        >
                          <Phone className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 bg-gray-800 hover:bg-gray-700 border-gray-700"
                          onClick={() => window.open(`mailto:${request.tenantEmail}`)}
                        >
                          <Mail className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </main>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="bg-gray-900 text-white border-gray-800">
          <DialogHeader>
            <DialogTitle>{actionType === "confirm" ? "Confirm Request" : "Mark as Complete"}</DialogTitle>
          </DialogHeader>

          {selectedRequest && (
            <div className="py-4">
              <p className="mb-4">
                {actionType === "confirm"
                  ? "Are you sure you want to confirm this maintenance request?"
                  : "Are you sure you want to mark this request as completed? This will send an email notification to the tenant."}
              </p>

              <div className="bg-gray-800 p-4 rounded-lg">
                <p>
                  <strong>Request:</strong> {selectedRequest.issueTitle || "Maintenance Request"}
                </p>
                <p>
                  <strong>Tenant:</strong> {selectedRequest.tenantName}
                </p>
                <p>
                  <strong>Location:</strong> {selectedRequest.issueLocation}
                </p>
                <p>
                  <strong>Residence:</strong> {selectedRequest.residence}
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={updatingStatus}
              className="bg-gray-800 hover:bg-gray-700 border-gray-700"
            >
              Cancel
            </Button>
            <Button
              onClick={() =>
                handleStatusUpdate(
                  selectedRequest.id,
                  actionType === "confirm" ? "Confirmed" : "Completed",
                  selectedRequest,
                )
              }
              disabled={updatingStatus}
              className={actionType === "confirm" ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700"}
            >
              {updatingStatus ? "Updating..." : actionType === "confirm" ? "Confirm Request" : "Mark Complete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
