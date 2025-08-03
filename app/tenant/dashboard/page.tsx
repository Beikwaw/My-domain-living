"use client"

import { useEffect, useState } from "react"
import { MessageSquare, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { collection, getDocs, query, where, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"

interface MaintenanceRequest {
  id: string
  issueType: string
  issueTitle: string
  issueLocation: string
  description: string
  submittedAt: any
  lastUpdatedAt: any
  status: string
  rating?: number
  feedback?: string
  hasFeedback?: boolean
  urgencyLevel: string
  residence: string
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString)
  const day = String(date.getDate()).padStart(2, "0")
  const month = String(date.getMonth() + 1).padStart(2, "0") // Month is 0-indexed
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

const mockMaintenanceRequests: MaintenanceRequest[] = [
  {
    id: "1",
    issueType: "Plumbing",
    issueTitle: "Leaky Faucet",
    issueLocation: "Kitchen Sink",
    description: "The faucet in the kitchen sink is constantly dripping.",
    submittedAt: "2024-07-20T10:00:00",
    lastUpdatedAt: "2024-07-20T10:00:00",
    status: "In Progress",
    urgencyLevel: "High",
    residence: "Apartment 1A",
  },
  {
    id: "2",
    issueType: "Electrical",
    issueTitle: "Faulty Wiring",
    issueLocation: "Living Room",
    description: "The lights in the living room flicker intermittently.",
    submittedAt: "2024-07-22T14:30:00",
    lastUpdatedAt: "2024-07-22T14:30:00",
    status: "In Progress",
    urgencyLevel: "Medium",
    residence: "Apartment 2B",
  },
  {
    id: "3",
    issueType: "Appliance",
    issueTitle: "Broken Refrigerator",
    issueLocation: "Kitchen",
    description: "The refrigerator is not cooling properly.",
    submittedAt: "2024-07-25T08:15:00",
    lastUpdatedAt: "2024-07-25T08:15:00",
    status: "Completed",
    rating: 4,
    feedback: "The technician was prompt and fixed the issue quickly.",
    hasFeedback: true,
    urgencyLevel: "High",
    residence: "Apartment 3C",
  },
  {
    id: "4",
    issueType: "Plumbing",
    issueTitle: "Clogged Drain",
    issueLocation: "Bathroom Sink",
    description: "The bathroom sink is draining very slowly.",
    submittedAt: "2024-07-28T16:45:00",
    lastUpdatedAt: "2024-07-28T16:45:00",
    status: "Completed",
    urgencyLevel: "Medium",
    residence: "Apartment 4D",
  },
]

const TenantDashboard = () => {
  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRequest[]>(mockMaintenanceRequests)
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<MaintenanceRequest | null>(null)
  const [rating, setRating] = useState(0)
  const [feedbackText, setFeedbackText] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Simulate fetching maintenance requests from an API
    // In a real application, you would fetch data from your backend here
    // For now, we'll use the mock data
    // setMaintenanceRequests(mockMaintenanceRequests)
    const userId = "tenant123" // Replace with actual user ID
    fetchMaintenanceRequests(userId)
  }, [])

  const fetchMaintenanceRequests = async (userId: string) => {
    try {
      const requestsQuery = query(
        collection(db, "maintenanceRequests"),
        where("tenantId", "==", userId),
        orderBy("submittedAt", "desc"),
      )
      const querySnapshot = await getDocs(requestsQuery)
      const requests = querySnapshot.docs.map((doc) => {
        const data = doc.data()
        return {
          id: doc.id,
          issueType: data.issueType || "Maintenance",
          issueTitle: data.issueTitle || data.issueType || "Maintenance Request",
          issueLocation: data.issueLocation || "",
          description: data.description || "",
          submittedAt: data.submittedAt,
          lastUpdatedAt: data.lastUpdatedAt || data.submittedAt,
          status: data.status || "Pending",
          rating: data.rating,
          feedback: data.feedback,
          hasFeedback: data.hasFeedback || false,
          urgencyLevel: data.urgencyLevel || "Medium",
          residence: data.residence || "",
        } as MaintenanceRequest
      })
      setMaintenanceRequests(requests)
    } catch (error: any) {
      setError(error.message || "Failed to load maintenance requests")
    }
  }

  const inProgressRequests = maintenanceRequests.filter((request) => request.status === "In Progress")
  const completedRequests = maintenanceRequests.filter((request) => request.status === "Completed")

  const openFeedbackDialog = (request: MaintenanceRequest) => {
    setSelectedRequest(request)
    setFeedbackDialogOpen(true)
    setRating(request.rating || 0)
    setFeedbackText(request.feedback || "")
  }

  const closeFeedbackDialog = () => {
    setSelectedRequest(null)
    setFeedbackDialogOpen(false)
    setRating(0)
    setFeedbackText("")
  }

  const submitFeedback = () => {
    if (!selectedRequest) return

    // Update the maintenance request with the feedback
    const updatedRequests = maintenanceRequests.map((request) => {
      if (request.id === selectedRequest.id) {
        return {
          ...request,
          rating: rating,
          feedback: feedbackText,
          hasFeedback: true,
        }
      }
      return request
    })

    setMaintenanceRequests(updatedRequests)
    closeFeedbackDialog()
  }

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-semibold mb-6">Tenant Dashboard</h1>

      {/* In Progress Requests */}
      <section className="mb-8">
        <h2 className="text-2xl font-medium mb-4">In Progress Requests</h2>
        {inProgressRequests.length === 0 ? (
          <p>No maintenance requests in progress.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {inProgressRequests.map((request) => (
              <div key={request.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">{request.issueTitle}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {request.issueLocation} • {formatDate(request.submittedAt)}
                      </p>
                    </div>
                    <div className="flex items-center">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          request.status === "In Progress"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {request.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-gray-700">{request.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Completed Requests */}
      <section>
        <h2 className="text-2xl font-medium mb-4">Completed Requests</h2>
        {completedRequests.length === 0 ? (
          <p>No completed maintenance requests.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedRequests.map((request) => (
              <div key={request.id} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-gray-900">{request.issueTitle}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {request.issueLocation} • {formatDate(request.submittedAt)}
                      </p>
                    </div>
                    <div className="flex items-center">
                      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">
                        {request.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-gray-700">{request.description}</p>

                  {/* Show feedback UI based on status and whether feedback exists */}
                  {request.status === "Completed" && (
                    <div className="mt-4">
                      {request.hasFeedback ? (
                        <div className="mt-2 p-3 bg-gray-50 rounded-md">
                          <p className="text-sm font-medium text-gray-700 mb-1">Your Rating</p>
                          <div className="flex items-center">
                            <div className="flex mr-2">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`h-4 w-4 ${
                                    star <= (request.rating || 0) ? "text-yellow-500 fill-yellow-500" : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-sm text-gray-500">Feedback provided</span>
                          </div>
                        </div>
                      ) : (
                        <Button
                          onClick={() => openFeedbackDialog(request)}
                          className="w-full mt-2 bg-red-600 hover:bg-red-700 text-white"
                        >
                          <MessageSquare className="mr-2 h-4 w-4" />
                          Provide Feedback
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feedback Dialog */}
      <Dialog open={feedbackDialogOpen} onOpenChange={setFeedbackDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Provide Feedback</DialogTitle>
            <DialogDescription>How was your experience with this maintenance request?</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="rating" className="text-right">
                Rating
              </Label>
              <div className="col-span-3 flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    onClick={() => setRating(star)}
                    className={`h-6 w-6 cursor-pointer ${
                      star <= rating ? "text-yellow-500 fill-yellow-500" : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="feedback">Feedback</Label>
              <Textarea
                id="feedback"
                placeholder="Tell us more about your experience."
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
              />
            </div>
          </div>
          <Button onClick={submitFeedback}>Submit Feedback</Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TenantDashboard
