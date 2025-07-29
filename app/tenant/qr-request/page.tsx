"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import Image from "next/image"
import { addDoc, collection, serverTimestamp } from "firebase/firestore"
import { ref, uploadBytes, getDownloadURL } from "firebase/storage"
import { db, storage } from "@/lib/firebase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Upload, AlertCircle, CheckCircle, X, QrCode } from "lucide-react"

export default function QRMaintenanceRequest() {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [requestId, setRequestId] = useState("")

  // Get residence from QR code parameter
  const qrResidence = searchParams.get("residence") || ""

  const [formData, setFormData] = useState({
    name: "",
    surname: "",
    roomNumber: "",
    contactNumber: "",
    emailAddress: "",
    residence: qrResidence,
    issueTitle: "",
    issueLocation: "",
    urgencyLevel: "",
    description: "",
  })

  const [images, setImages] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])
  const [imageError, setImageError] = useState<string | null>(null)
  const [showHighUrgencyDisclaimer, setShowHighUrgencyDisclaimer] = useState(false)

  useEffect(() => {
    if (qrResidence) {
      setFormData((prev) => ({ ...prev, residence: qrResidence }))
    }
  }, [qrResidence])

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
        setImageError("Please upload valid image files")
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
    return `QR-${timestamp.slice(-6)}-${random}`
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setImageError(null)

    // Validate all required fields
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
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(formData.emailAddress)) {
      setError("Please enter a valid email address")
      return
    }

    if (formData.urgencyLevel === "High" && images.length === 0) {
      setError("Please upload at least one image for high urgency requests")
      return
    }

    try {
      setSubmitting(true)

      const generatedRequestId = generateRequestId()
      setRequestId(generatedRequestId)

      const tenantCode = `QR-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

      const requestRef = await addDoc(collection(db, "maintenanceRequests"), {
        requestId: generatedRequestId,
        tenantId: "qr-request",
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
        isQRRequest: true,
        contactNumber: formData.contactNumber,
        email: formData.emailAddress,
      })

      const imageUrls: string[] = []
      if (images.length > 0 && formData.urgencyLevel === "High") {
        try {
          for (let i = 0; i < images.length; i++) {
            const image = images[i]
            const fileName = `${Date.now()}_${i}_${image.name.replace(/[^a-zA-Z0-9.]/g, "_")}`
            const storageRef = ref(storage, `maintenance-requests/${requestRef.id}/${fileName}`)

            await uploadBytes(storageRef, image)
            const imageUrl = await getDownloadURL(storageRef)
            imageUrls.push(imageUrl)
          }
        } catch (storageError: any) {
          console.error("Storage error:", storageError)
          setError(`Image upload failed: ${storageError.message}. Your request has been submitted without images.`)
        }
      }

      setSuccess(true)
      setSubmitting(false)
    } catch (err: any) {
      console.error("Error submitting request:", err)
      setError(err.message || "An error occurred while submitting your request")
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center pb-2">
              <div className="flex justify-center items-center gap-4 mb-4">
                <QrCode className="h-8 w-8 text-red-600" />
                <Image src="/logo.png" alt="My Domain Logo" width={100} height={100} className="mx-auto" />
                <Image src="/reztek-logo.png" alt="RezTek Logo" width={120} height={40} className="mx-auto" />
              </div>
              <CardTitle className="text-2xl font-bold text-green-600">QR Request Submitted Successfully!</CardTitle>
              <CardDescription className="text-gray-600">
                Your maintenance request has been received and will be processed soon.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-center">
                <CheckCircle className="h-16 w-16 text-green-500" />
              </div>

              <div className="bg-gray-50 p-6 rounded-md text-center border">
                <p className="text-sm text-gray-600 mb-2">Your Request ID</p>
                <p className="text-3xl font-mono font-bold text-red-600">{requestId}</p>
                <p className="text-sm text-gray-600 mt-2">Please save this number for future reference</p>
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

                  <div className="text-gray-600">Issue Location:</div>
                  <div className="font-medium text-gray-900">{formData.issueLocation}</div>

                  <div className="text-gray-600">Urgency Level:</div>
                  <div className="font-medium text-gray-900">{formData.urgencyLevel}</div>
                </div>
              </div>

              <Alert className="bg-blue-50 border-blue-200">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  You will receive email notifications about the status of your request at {formData.emailAddress}
                </AlertDescription>
              </Alert>

              <div className="bg-gray-50 p-4 rounded-md border">
                <p className="font-bold text-gray-900">Contact Information</p>
                <p className="text-gray-600">{formData.residence} Front Desk - 068 204 0814</p>
              </div>

              <div className="flex flex-col gap-4">
                <Button onClick={() => (window.location.href = "/")} className="bg-red-600 hover:bg-red-700 text-white">
                  Return to Homepage
                </Button>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  className="border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Submit Another Request
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center gap-4 mb-4">
            <QrCode className="h-8 w-8 text-red-600" />
            <Image src="/logo.png" alt="My Domain Logo" width={80} height={80} />
            <div className="text-center">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">QR Maintenance Request</h1>
              <p className="text-gray-600">Submit a maintenance request via QR code</p>
            </div>
            <Image src="/reztek-logo.png" alt="RezTek Logo" width={100} height={35} />
          </div>
          {qrResidence && <p className="text-red-600 font-medium">Residence: {qrResidence}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto">
          {error && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Tenant Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-900">Tenant Details</CardTitle>
              <CardDescription className="text-gray-600">Please provide your personal information</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-gray-900">
                  Name *
                </Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="border-gray-300"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="surname" className="text-gray-900">
                  Surname *
                </Label>
                <Input
                  id="surname"
                  name="surname"
                  value={formData.surname}
                  onChange={handleChange}
                  className="border-gray-300"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="roomNumber" className="text-gray-900">
                  Room Number *
                </Label>
                <Input
                  id="roomNumber"
                  name="roomNumber"
                  value={formData.roomNumber}
                  onChange={handleChange}
                  className="border-gray-300"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contactNumber" className="text-gray-900">
                  Contact Number *
                </Label>
                <Input
                  id="contactNumber"
                  name="contactNumber"
                  value={formData.contactNumber}
                  onChange={handleChange}
                  className="border-gray-300"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="emailAddress" className="text-gray-900">
                  Email Address *
                </Label>
                <Input
                  id="emailAddress"
                  name="emailAddress"
                  type="email"
                  value={formData.emailAddress}
                  onChange={handleChange}
                  className="border-gray-300"
                  required
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="residence" className="text-gray-900">
                  Residence Selection *
                </Label>
                <Select
                  onValueChange={(value) => handleSelectChange("residence", value)}
                  value={formData.residence}
                  required
                >
                  <SelectTrigger className="border-gray-300">
                    <SelectValue placeholder="Select residence" />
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
          <Card>
            <CardHeader>
              <CardTitle className="text-gray-900">Issue Details</CardTitle>
              <CardDescription className="text-gray-600">
                Please provide details about your maintenance issue
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="issueTitle" className="text-gray-900">
                  Issue Title *
                </Label>
                <Input
                  id="issueTitle"
                  name="issueTitle"
                  value={formData.issueTitle}
                  onChange={handleChange}
                  placeholder="Brief title describing the issue"
                  className="border-gray-300"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="issueLocation" className="text-gray-900">
                    Issue Location *
                  </Label>
                  <Select onValueChange={(value) => handleSelectChange("issueLocation", value)} required>
                    <SelectTrigger className="border-gray-300">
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
                  <Label htmlFor="urgencyLevel" className="text-gray-900">
                    Urgency Level *
                  </Label>
                  <Select onValueChange={(value) => handleSelectChange("urgencyLevel", value)} required>
                    <SelectTrigger className="border-gray-300">
                      <SelectValue placeholder="Select urgency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                  {formData.urgencyLevel === "High" && (
                    <p className="text-xs text-red-600">
                      * Image upload is required for high urgency requests (up to 3 images)
                    </p>
                  )}
                </div>
              </div>

              {showHighUrgencyDisclaimer && (
                <Alert className="bg-red-50 border-red-200">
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
                  <Label htmlFor="images" className="text-gray-900">
                    Image Upload (Required - Up to 3 images)
                  </Label>

                  <div className="border-2 border-dashed border-gray-300 rounded-md p-4 text-center">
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
                        <Upload className="h-10 w-10 text-gray-400 mb-2" />
                        <p className="text-sm text-gray-600">Click to upload images of the issue</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {images.length}/3 images uploaded • JPEG, PNG, GIF, WEBP, BMP, TIFF
                        </p>
                        <p className="text-xs text-gray-500">Maximum size: 10MB per image</p>
                      </label>
                    )}

                    {imageError && <p className="text-xs text-red-600 mt-2">{imageError}</p>}
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      {imagePreviews.map((preview, index) => (
                        <div key={index} className="relative">
                          <img
                            src={preview || "/placeholder.svg"}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-32 object-cover rounded-md border"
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
                          <p className="text-xs text-gray-500 mt-1 text-center">Image {index + 1}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description" className="text-gray-900">
                  Description (Textarea) *
                </Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Please describe the issue in detail"
                  className="border-gray-300 min-h-[120px]"
                  required
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-center">
            <Button
              type="submit"
              className="w-full md:w-auto px-12 py-3 bg-red-600 hover:bg-red-700 text-white text-lg font-semibold"
              disabled={submitting}
            >
              {submitting ? "Submitting Request..." : "Submit Button"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
