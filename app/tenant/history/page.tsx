"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { db } from "@/lib/firebase"
import { collection, getDocs, query, orderBy, where, type DocumentData } from "firebase/firestore"
import { useAuth } from "@/context/AuthContext"
import { MapPin, MessageSquare } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

interface MaintenanceRequest {
  id: string
  tenantId: string
  tenantName: string
  tenantEmail: string
  tenantPhone: string
  roomNumber: string
  residence: string
  tenantCode: string
  issueTitle: string
  issueLocation: string
  urgencyLevel: string
  description: string
  status: string
  submittedAt: any
  imageUrl: string | null
  hasFeedback: boolean
  rating: number | null
}

const RequestHistory = () => {
  const [requestsList, setRequestsList] = useState<MaintenanceRequest[]>([])
  const { currentUser, loading: authLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    const fetchRequests = async () => {
      if (!currentUser || authLoading) return

      const requestsCollection = collection(db, "maintenanceRequests")
      const q = query(requestsCollection, where("tenantId", "==", currentUser.uid), orderBy("submittedAt", "desc"))

      try {
        const querySnapshot = await getDocs(q)
        const requests: MaintenanceRequest[] = []

        querySnapshot.forEach((doc) => {
          const data = doc.data() as DocumentData
          requests.push({
            id: doc.id,
            tenantId: data.tenantId,
            tenantName: data.tenantName,
            tenantEmail: data.tenantEmail,
            tenantPhone: data.tenantPhone,
            roomNumber: data.roomNumber,
            residence: data.residence,
            tenantCode: data.tenantCode,
            issueTitle: data.issueTitle || "Maintenance Request",
            issueLocation: data.issueLocation,
            urgencyLevel: data.urgencyLevel,
            description: data.description,
            status: data.status,
            submittedAt: data.submittedAt?.toDate() || new Date(),
            imageUrl: data.imageUrl || null,
            hasFeedback: data.hasFeedback || false,
            rating: data.rating || null,
          })
        })

        setRequestsList(requests)
      } catch (error) {
        console.error("Error fetching requests:", error)
      }
    }

    fetchRequests()
  }, [currentUser, authLoading])

  return (
    <div className="container py-10">
      <div className="mb-8 flex justify-between items-center">
        <h1 className="text-2xl font-bold">Request History</h1>
        <Button onClick={() => router.push("/tenant")}>Submit New Request</Button>
      </div>
      <div className="grid grid-cols-1 gap-6">
        {requestsList.length === 0 ? (
          <div className="text-gray-500 text-center">No requests found.</div>
        ) : (
          requestsList.map((request) => (
            <Card key={request.id}>
              <CardHeader>
                <CardTitle>Request ID: {request.id}</CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <div className="space-y-3">
                      <div>
                        <div className="text-sm text-gray-400">Issue Title</div>
                        <div className="font-medium">{request.issueTitle || "Maintenance Request"}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400 flex items-center">
                          <MapPin className="h-3 w-3 mr-1" /> Location
                        </div>
                        <div className="font-medium">{request.issueLocation}</div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-400">Description</div>
                        <p className="text-sm">{request.description}</p>
                      </div>
                    </div>
                  </div>
                  {request.imageUrl && (
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Attached Image</div>
                      <Image
                        src={request.imageUrl || "/placeholder.svg"}
                        alt="Request image"
                        width={200}
                        height={150}
                        className="rounded-md object-cover"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
              <div className="flex justify-between items-center p-4">
                <div className="text-sm text-gray-500">Submitted on: {request.submittedAt.toLocaleDateString()}</div>
                {request.hasFeedback ? (
                  <span className="text-green-500 font-medium">Feedback Submitted</span>
                ) : (
                  <Link href={`/tenant/feedback/${request.id}`}>
                    <Button size="sm">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Submit Feedback
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default RequestHistory
