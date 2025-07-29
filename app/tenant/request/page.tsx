"use client"

import type React from "react"

import { useState } from "react"
import Image from "next/image"
import { addDoc, collection, serverTimestamp, query, where, getDocs } from "firebase/firestore"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { db, storage } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, AlertCircle, CheckCircle, X, ArrowLeft, Edit, Star, MessageSquare } from "lucide-react"

export default function MaintenanceRequest() {
  const [currentStep, setCurrentStep] = useState<"form" | "confirm" | "success" | "feedback">("form")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [requestId, setRequestId] = useState("")

  // Feedback state
  const [feedbackStep, setFeedbackStep] = useState<"form" | "success" | "error">("form")
  const [feedbackData, setFeedbackData] = useState({
    requestId: "",
    rating: 0,
    comment: "",
  })
  const [feedbackError, setFeedbackError] = useState("")
  const [submittingFeedback, setSubmittingFeedback] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    surname: "",
    roomNumber: "",
    contactNumber: "",
    emailAddress: "",
    residence: "",
    issueTitle: "",
    issueLocation: "",
    urgencyLevel: "",
    description: "",
  })

  const [images, setImages] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [imageError, setImageError] = useState<string | null>(null)
  const [showHighUrgencyDisclaimer, setShowHighUrgencyDisclaimer] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))

    if (name === "urgencyLevel") {
      setShowHighUrgencyDisclaimer(value === "High")

      if (value !== "High" && formData.urgencyLevel === "High") {
        setImages([])
        setImagePreviews([])
      }
    }
  }

  const handleFeedbackChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFeedbackData((prev) => ({ ...prev, [name]: value }))
  }

  const handleRatingChange = (rating: number) => {
    setFeedbackData((prev) => ({ ...prev, rating }))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError(null)
    const files = Array.from(e.target.files || [])

    if (files.length === 0) return

    if (images.length + files.length > 3) {
      setImageError("Maximum 3 images allowed for high urgency requests")
      return
    }

    const validImageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp", "image/tiff"]

    const validFiles: File[] = []
    const newPreviews: string[] = []

    for (const file of files) {
      if (!validImageTypes.includes(file.type)) {
        setImageError("Please upload valid image files (JPEG, PNG, GIF, WEBP, BMP, TIFF)")
        continue
      }

      const maxSize = 10 * 1024 * 1024
      if (file.size > maxSize) {
        setImageError(`File ${file.name} exceeds 10MB limit`)
        continue
      }

      validFiles.push(file)

      const reader = new FileReader()
      reader.onloadend = () => {
        newPreviews.push(reader.result as string)
        if (newPreviews.length === validFiles.length) {
          setImagePreviews((prev) => [...prev, ...newPreviews])
        }
      }
      reader.readAsDataURL(file)
    }

    if (validFiles.length > 0) {
      setImages((prev) => [...prev, ...validFiles])
    }
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
    setImagePreviews((prev) => prev.filter((_, i) => i !== index))
    setImageError(null)
  }

  const generateRequestId = () => {
    const timestamp = Date.now().toString()
    const random = Math.random().toString(36).substr(2, 6).toUpperCase()
    return `REQ-${timestamp.slice(-6)}-${random}`
  }

  const validateForm = () => {
    const requiredFields = [
      "name",
      "surname",
      "roomNumber",
      "contactNumber",
      "emailAddress",
      "residence",
      "issueTitle",
      "issueLocation",
      "urgencyLevel",
      "description",
    ]

    const missingFields = requiredFields.filter((field) => !formData[field as keyof typeof formData])

    if (missingFields.length > 0) {
      setError("Please fill in all required fields")
      return false
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.emailAddress)) {
      setError("Please enter a valid email address")
      return false
    }

    if (formData.urgencyLevel === "High" && images.length === 0) {
      setError("Please upload at least one image for high urgency requests")
      return false
    }

    return true
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (validateForm()) {
      setCurrentStep("confirm")
    }
  }

  const handleConfirmSubmit = async () => {
    try {
      setSubmitting(true)

      const generatedRequestId = generateRequestId()
      setRequestId(generatedRequestId)

      const tenantCode = `GUEST-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

      const requestRef = await addDoc(collection(db, "maintenanceRequests"), {
        requestId: generatedRequestId,
        tenantId: "guest-user",
        tenantName: `${formData.name} ${formData.surname}`,
        tenantEmail: formData.emailAddress,
        tenantPhone: formData.contactNumber,
        roomNumber: formData.roomNumber,
        residence: formData.residence,
        tenantCode: tenantCode,
        issueTitle: formData.issueTitle,
        issueLocation: formData.issueLocation,
        urgencyLevel: formData.urgencyLevel,
        issueDescription: formData.description,
        imageUrls: [],
        status: "Pending",
        hasFeedback: false,
        rating: null,
        submittedAt: serverTimestamp(),
        lastUpdatedAt: serverTimestamp(),
        isGuestRequest: true,
        contactNumber: formData.contactNumber,
        email: formData.emailAddress,
      })

      const imageUrls: string[] = []
      if (images.length > 0 && formData.urgencyLevel === "High") {
        try {
          for (let i = 0; i < images.length; i++) {
            const image = images[i]
            const fileName = `${Date.now()}_${i}_${image.name.replace(/[^a-zA-Z0-9.]/g, "_")}`
            const storageRef = ref(storage, `maintenanceRequests/${requestRef.id}/${fileName}`)

            await uploadBytes(storageRef, image)
            const imageUrl = await getDownloadURL(storageRef)
            imageUrls.push(imageUrl)
          }
        } catch (storageError: any) {
          console.error("Storage error:", storageError)
        }
      }

      setCurrentStep("success")
      setSubmitting(false)
    } catch (err: any) {
      console.error("Error submitting request:", err)
      setError(err.message || "An error occurred while submitting your request")
      setSubmitting(false)
    }
  }

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedbackError("")

    if (!feedbackData.requestId.trim()) {
      setFeedbackError("Please enter a request ID")
      return
    }

    if (feedbackData.rating === 0) {
      setFeedbackError("Please select a rating")
      return
    }

    if (!feedbackData.comment.trim()) {
      setFeedbackError("Please enter your feedback comment")
      return
    }

    try {
      setSubmittingFeedback(true)

      // Check if request ID exists
      const requestQuery = query(
        collection(db, "maintenanceRequests"),
        where("requestId", "==", feedbackData.requestId.trim()),
      )
      const requestSnapshot = await getDocs(requestQuery)

      if (requestSnapshot.empty) {
        setFeedbackError("Request ID is not valid. Please try again or contact management.")
        setSubmittingFeedback(false)
        return
      }

      const requestDoc = requestSnapshot.docs[0]
      const requestData = requestDoc.data()

      // Check if feedback already exists for this request
      const feedbackQuery = query(collection(db, "feedback"), where("requestId", "==", feedbackData.requestId.trim()))
      const feedbackSnapshot = await getDocs(feedbackQuery)

      if (!feedbackSnapshot.empty) {
        setFeedbackError("Feedback has already been submitted for this request.")
        setSubmittingFeedback(false)
        return
      }

      // Submit feedback
      await addDoc(collection(db, "feedback"), {
        requestId: feedbackData.requestId.trim(),
        tenantId: requestData.tenantId || "guest-user",
        tenantName: requestData.tenantName,
        tenantEmail: requestData.tenantEmail,
        residence: requestData.residence,
        roomNumber: requestData.roomNumber,
        rating: feedbackData.rating.toString(),
        comment: feedbackData.comment.trim(),
        status: requestData.status,
        createdAt: serverTimestamp(),
      })

      // Update the maintenance request to mark it as having feedback
      await addDoc(collection(db, "maintenanceRequests"), {
        ...requestDoc.data(),
        hasFeedback: true,
        rating: feedbackData.rating,
      })

      setFeedbackStep("success")
      setSubmittingFeedback(false)
    } catch (err: any) {
      console.error("Error submitting feedback:", err)
      setFeedbackError("An error occurred while submitting your feedback. Please try again.")
      setSubmittingFeedback(false)
    }
  }

  if (currentStep === "feedback") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 via-black to-red-800 relative overflow-hidden">
        {/* Background Logo */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5">
          <Image src="/my-domain-logo.png" alt="Background" width={800} height={800} className="object-contain" />
        </div>

        <div className="relative z-10 container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto bg-white/95 backdrop-blur-sm border-2 border-red-600 shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-red-600 to-black text-white rounded-t-lg">
              <div className="flex justify-center items-center gap-4 mb-4">
                <Image src="/my-domain-logo.png" alt="My Domain Logo" width={60} height={60} />
                <CardTitle className="text-2xl font-bold">Provide Feedback</CardTitle>
                <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={100} height={50} />
              </div>
              <CardDescription className="text-gray-200 text-center">
                Share your experience with our maintenance service
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {feedbackStep === "success" ? (
                <div className="text-center space-y-6">
                  <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">Thank You for Your Feedback!</h3>
                    <p className="text-gray-600">Your feedback has been submitted successfully.</p>
                  </div>
                  <div className="flex flex-col gap-4">
                    <Button onClick={() => setCurrentStep("form")} className="bg-red-600 hover:bg-red-700 text-white">
                      Submit Another Request
                    </Button>
                    <Button
                      onClick={() => (window.location.href = "/")}
                      variant="outline"
                      className="border-red-600 text-red-600 hover:bg-red-50"
                    >
                      Return to Homepage
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="space-y-6">
                  {feedbackError && (
                    <Alert className="bg-red-50 border-red-200">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <AlertDescription className="text-red-800">{feedbackError}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="requestId" className="text-gray-900 font-medium">
                      Request ID *
                    </Label>
                    <Input
                      id="requestId"
                      name="requestId"
                      value={feedbackData.requestId}
                      onChange={handleFeedbackChange}
                      placeholder="Enter your request ID (e.g., REQ-123456-ABC123)"
                      className="border-2 border-gray-300 focus:border-red-500"
                      required
                    />
                    <p className="text-xs text-gray-600">
                      Enter the request ID you received when you submitted your maintenance request
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-gray-900 font-medium">Rating *</Label>
                    <div className="flex items-center space-x-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleRatingChange(star)}
                          className={`p-1 transition-colors ${
                            star <= feedbackData.rating ? "text-yellow-500" : "text-gray-300"
                          }`}
                        >
                          <Star
                            className={`h-8 w-8 ${star <= feedbackData.rating ? "fill-yellow-500" : "fill-gray-300"}`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-sm text-gray-600">
                        {feedbackData.rating > 0 ? `${feedbackData.rating}/5` : "Select rating"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="comment" className="text-gray-900 font-medium">
                      Feedback Comment *
                    </Label>
                    <Textarea
                      id="comment"
                      name="comment"
                      value={feedbackData.comment}
                      onChange={handleFeedbackChange}
                      placeholder="Please describe your experience with our maintenance service..."
                      className="border-2 border-gray-300 focus:border-red-500 min-h-[120px]"
                      required
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCurrentStep("form")}
                      className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                    >
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back to Request Form
                    </Button>
                    <Button
                      type="submit"
                      disabled={submittingFeedback}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                    >
                      {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (currentStep === "success") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 via-black to-red-800 relative overflow-hidden">
        {/* Background Logo */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5">
          <Image src="/my-domain-logo.png" alt="Background" width={800} height={800} className="object-contain" />
        </div>

        <div className="relative z-10 container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto bg-white/95 backdrop-blur-sm border-2 border-red-600 shadow-2xl">
            <CardHeader className="text-center pb-2 bg-gradient-to-r from-red-600 to-black text-white rounded-t-lg">
              <div className="flex justify-center items-center gap-4 mb-4">
                <Image src="/my-domain-logo.png" alt="My Domain Logo" width={80} height={80} />
                <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={120} height={60} />
              </div>
              <CardTitle className="text-2xl font-bold">Request Submitted Successfully!</CardTitle>
              <CardDescription className="text-gray-200">
                Your maintenance request has been received and will be processed soon.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <div className="flex justify-center">
                <CheckCircle className="h-16 w-16 text-green-500" />
              </div>

              <div className="bg-red-50 p-6 rounded-md text-center border-2 border-red-200">
                <p className="text-sm text-gray-700 mb-2">Your Request ID</p>
                <p className="text-3xl font-mono font-bold text-red-600">{requestId}</p>
                <p className="text-sm text-gray-700 mt-2">Please save this number for future reference</p>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg border">
                <h3 className="font-bold text-lg mb-3 text-center text-gray-900">Request Details</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="text-gray-600">Name:</div>
                  <div className="font-medium text-gray-900">
                    {formData.name} {formData.surname}
                  </div>
                  <div className="text-gray-600">Room Number:</div>
                  <div className="font-medium text-gray-900">{formData.roomNumber}</div>
                  <div className="text-gray-600">Residence:</div>
                  <div className="font-medium text-gray-900">{formData.residence}</div>
                  <div className="text-gray-600">Issue Title:</div>
                  <div className="font-medium text-gray-900">{formData.issueTitle}</div>
                  <div className="text-gray-600">Urgency Level:</div>
                  <div className="font-medium text-gray-900">{formData.urgencyLevel}</div>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <Button onClick={() => (window.location.href = "/")} className="bg-red-600 hover:bg-red-700 text-white">
                  Return to Homepage
                </Button>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  className="border-red-600 text-red-600 hover:bg-red-50"
                >
                  Submit Another Request
                </Button>
                <Button
                  onClick={() => setCurrentStep("feedback")}
                  variant="outline"
                  className="border-blue-600 text-blue-600 hover:bg-blue-50"
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Provide Feedback
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (currentStep === "confirm") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-600 via-black to-red-800 relative overflow-hidden">
        {/* Background Logo */}
        <div className="absolute inset-0 flex items-center justify-center opacity-5">
          <Image src="/my-domain-logo.png" alt="Background" width={800} height={800} className="object-contain" />
        </div>

        <div className="relative z-10 container mx-auto px-4 py-8">
          <Card className="max-w-4xl mx-auto bg-white/95 backdrop-blur-sm border-2 border-red-600 shadow-2xl">
            <CardHeader className="bg-gradient-to-r from-red-600 to-black text-white rounded-t-lg">
              <div className="flex justify-center items-center gap-4 mb-4">
                <Image src="/my-domain-logo.png" alt="My Domain Logo" width={60} height={60} />
                <CardTitle className="text-2xl font-bold">Confirm Your Request</CardTitle>
                <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={100} height={50} />
              </div>
              <CardDescription className="text-gray-200 text-center">
                Please review your details before submitting
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {error && (
                <Alert className="bg-red-50 border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">{error}</AlertDescription>
                </Alert>
              )}

              {/* Tenant Details Review */}
              <div className="bg-gray-50 p-6 rounded-lg border">
                <h3 className="font-bold text-lg mb-4 text-gray-900 flex items-center">
                  <span>Tenant Details</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCurrentStep("form")}
                    className="ml-auto text-red-600 hover:text-red-700"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Name:</span>
                    <p className="font-medium text-gray-900">
                      {formData.name} {formData.surname}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Room Number:</span>
                    <p className="font-medium text-gray-900">{formData.roomNumber}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Contact Number:</span>
                    <p className="font-medium text-gray-900">{formData.contactNumber}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Email:</span>
                    <p className="font-medium text-gray-900">{formData.emailAddress}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-600">Residence:</span>
                    <p className="font-medium text-gray-900">{formData.residence}</p>
                  </div>
                </div>
              </div>

              {/* Issue Details Review */}
              <div className="bg-gray-50 p-6 rounded-lg border">
                <h3 className="font-bold text-lg mb-4 text-gray-900">Issue Details</h3>
                <div className="space-y-3">
                  <div>
                    <span className="text-gray-600">Issue Title:</span>
                    <p className="font-medium text-gray-900">{formData.issueTitle}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-gray-600">Location:</span>
                      <p className="font-medium text-gray-900">{formData.issueLocation}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Urgency Level:</span>
                      <p
                        className={`font-medium ${
                          formData.urgencyLevel === "High"
                            ? "text-red-600"
                            : formData.urgencyLevel === "Medium"
                              ? "text-yellow-600"
                              : "text-green-600"
                        }`}
                      >
                        {formData.urgencyLevel}
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-600">Description:</span>
                    <p className="font-medium text-gray-900 mt-1 p-3 bg-white rounded border">{formData.description}</p>
                  </div>
                  {images.length > 0 && (
                    <div>
                      <span className="text-gray-600">Attached Images ({images.length}):</span>
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {imagePreviews.map((preview, index) => (
                          <img
                            key={index}
                            src={preview || "/placeholder.svg"}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-20 object-cover rounded border"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep("form")}
                  className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Edit
                </Button>
                <Button
                  onClick={handleConfirmSubmit}
                  disabled={submitting}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white text-lg font-semibold py-3"
                >
                  {submitting ? "Submitting..." : "Confirm & Submit Request"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-600 via-black to-red-800 relative overflow-hidden">
      {/* Background Logo */}
      <div className="absolute inset-0 flex items-center justify-center opacity-5">
        <Image src="/my-domain-logo.png" alt="Background" width={800} height={800} className="object-contain" />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-6 mb-6">
            <Image src="/my-domain-logo.png" alt="My Domain Logo" width={80} height={80} />
            <div className="text-center">
              <h1 className="text-3xl md:text-4xl font-bold text-white drop-shadow-lg">Maintenance Request</h1>
              <p className="text-gray-200">Submit a maintenance request for your residence</p>
            </div>
            <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={120} height={60} />
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-6 max-w-4xl mx-auto">
          {error && (
            <Alert className="bg-red-100 border-red-300 shadow-lg">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 font-medium">{error}</AlertDescription>
            </Alert>
          )}

          {/* Tenant Details */}
          <Card className="bg-white/95 backdrop-blur-sm border-2 border-red-600 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-red-600 to-black text-white">
              <CardTitle className="text-xl">Tenant Details</CardTitle>
              <CardDescription className="text-gray-200">Please provide your personal information</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-900 font-medium">
                  Name *
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="surname" className="text-gray-900 font-medium">
                  Surname *
                </Label>
                <Input
                  id="surname"
                  name="surname"
                  value={formData.surname}
                  onChange={handleChange}
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="roomNumber" className="text-gray-900 font-medium">
                  Room Number *
                </Label>
                <Input
                  id="roomNumber"
                  name="roomNumber"
                  value={formData.roomNumber}
                  onChange={handleChange}
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactNumber" className="text-gray-900 font-medium">
                  Contact Number *
                </Label>
                <Input
                  id="contactNumber"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleChange}
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="emailAddress" className="text-gray-900 font-medium">
                  Email Address *
                </Label>
                <Input
                  id="emailAddress"
                  name="emailAddress"
                  type="email"
                  value={formData.emailAddress}
                  onChange={handleChange}
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="residence" className="text-gray-900 font-medium">
                  Residence Selection *
                </Label>
                <Select onValueChange={(value) => handleSelectChange("residence", value)} required>
                  <SelectTrigger className="border-2 border-gray-300 focus:border-red-500">
                    <SelectValue placeholder="Select your residence" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="My Domain Salt River">My Domain Salt River</SelectItem>
                    <SelectItem value="My Domain Observatory">My Domain Observatory</SelectItem>
                    <SelectItem value="Newground Living">Newground Living</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Issue Details */}
          <Card className="bg-white/95 backdrop-blur-sm border-2 border-red-600 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-red-600 to-black text-white">
              <CardTitle className="text-xl">Issue Details</CardTitle>
              <CardDescription className="text-gray-200">
                Please provide details about your maintenance issue
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
              <div className="space-y-2">
                <Label htmlFor="issueTitle" className="text-gray-900 font-medium">
                  Issue Title *
                </Label>
                <Input
                  id="issueTitle"
                  name="issueTitle"
                  value={formData.issueTitle}
                  onChange={handleChange}
                  placeholder="Brief title describing the issue"
                  className="border-2 border-gray-300 focus:border-red-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="issueLocation" className="text-gray-900 font-medium">
                    Issue Location *
                  </Label>
                  <Select onValueChange={(value) => handleSelectChange("issueLocation", value)} required>
                    <SelectTrigger className="border-2 border-gray-300 focus:border-red-500">
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Kitchen">Kitchen</SelectItem>
                      <SelectItem value="Bathroom">Bathroom</SelectItem>
                      <SelectItem value="Bedroom">Bedroom</SelectItem>
                      <SelectItem value="Living Area">Living Area</SelectItem>
                      <SelectItem value="Utilities">Utilities</SelectItem>
                      <SelectItem value="Electrical">Electrical</SelectItem>
                      <SelectItem value="Plumbing">Plumbing</SelectItem>
                      <SelectItem value="Air Conditioning">Air Conditioning</SelectItem>
                      <SelectItem value="Windows/Doors">Windows/Doors</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="urgencyLevel" className="text-gray-900 font-medium">
                    Urgency Level *
                  </Label>
                  <Select onValueChange={(value) => handleSelectChange("urgencyLevel", value)} required>
                    <SelectTrigger className="border-2 border-gray-300 focus:border-red-500">
                      <SelectValue placeholder="Select urgency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                  {formData.urgencyLevel === "High" && (
                    <p className="text-xs text-red-600 font-medium">
                      * Image upload is required for high urgency requests (up to 3 images)
                    </p>
                  )}
                </div>
              </div>

              {showHighUrgencyDisclaimer && (
                <Alert className="bg-red-50 border-red-300 shadow-lg">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">
                    <h4 className="font-bold mb-1">High Urgency Maintenance Disclaimer</h4>
                    <p className="text-sm">
                      This request form is for emergencies only, such as electrical faults, severe flooding, fire
                      sparks, or any issue posing immediate danger. Non-emergency or minor issues will not be attended
                      to through this channel.
                    </p>
                    <p className="text-sm mt-2">
                      Misuse of this service will result in your request being disregarded. Repeated abuse may lead to
                      further action.
                    </p>
                  </AlertDescription>
                </Alert>
              )}

              {formData.urgencyLevel === "High" && (
                <div className="space-y-2">
                  <Label htmlFor="images" className="text-gray-900 font-medium">
                    Image Upload (Required - Up to 3 images)
                  </Label>

                  <div className="border-2 border-dashed border-red-300 rounded-md p-4 text-center bg-red-50">
                    <input
                      type="file"
                      id="images"
                      accept="image/*"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                      disabled={images.length >= 3}
                    />

                    {images.length < 3 && (
                      <label htmlFor="images" className="cursor-pointer flex flex-col items-center justify-center py-6">
                        <Upload className="h-10 w-10 text-red-600 mb-2" />
                        <p className="text-sm text-gray-700 font-medium">Click to upload images of the issue</p>
                        <p className="text-xs text-gray-600 mt-1">
                          {images.length}/3 images uploaded • JPEG, PNG, GIF, WEBP, BMP, TIFF
                        </p>
                        <p className="text-xs text-gray-600">Maximum size: 10MB per image</p>
                      </label>
                    )}

                    {imageError && <p className="text-xs text-red-600 mt-2 font-medium">{imageError}</p>}
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative">
                          <img
                            src={preview || "/placeholder.svg"}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-md border-2 border-red-200"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            className="absolute top-1 right-1 h-6 w-6 p-0"
                            onClick={() => removeImage(index)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                          <p className="text-xs text-gray-600 mt-1 text-center font-medium">Image {index + 1}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-900 font-medium">
                  Description (Textarea) *
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Please describe the issue in detail"
                  className="border-2 border-gray-300 focus:border-red-500 min-h-[120px]"
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-center">
            <Button
              type="submit"
              className="w-full md:w-auto px-12 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white text-xl font-bold shadow-2xl transform hover:scale-105 transition-all duration-200"
            >
              Review & Submit Request
            </Button>
          </div>

          {/* Feedback Section */}
          <Card className="bg-white/95 backdrop-blur-sm border-2 border-blue-600 shadow-xl">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
              <CardTitle className="text-xl flex items-center">
                <MessageSquare className="h-5 w-5 mr-2" />
                Provide Feedback
              </CardTitle>
              <CardDescription className="text-gray-200">
                Already submitted a request? Share your experience with our service
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <p className="text-gray-700 mb-4">
                If you have already submitted a maintenance request and would like to provide feedback on our service,
                click the button below.
              </p>
              <Button
                type="button"
                onClick={() => setCurrentStep("feedback")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Provide Feedback
              </Button>
            </CardContent>
          </Card>
        </form>
      </div>
    </div>
  )
}
