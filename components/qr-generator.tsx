"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { QrCode, Download, Copy } from "lucide-react"
import { toast } from "sonner"

interface QRGeneratorProps {
  baseUrl?: string
}

export default function QRGenerator({ baseUrl = "https://your-domain.com" }: QRGeneratorProps) {
  const [selectedResidence, setSelectedResidence] = useState("")
  const [qrCodeUrl, setQrCodeUrl] = useState("")

  const residences = [
    { value: "Salt River", label: "My Domain Salt River" },
    { value: "Observatory", label: "My Domain Observatory" },
    { value: "Newground Living", label: "Newground Living" },
  ]

  const generateQRCode = () => {
    if (!selectedResidence) {
      toast.error("Please select a residence")
      return
    }

    const requestUrl = `${baseUrl}/tenant/qr-request?residence=${encodeURIComponent(selectedResidence)}`
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(requestUrl)}`

    setQrCodeUrl(qrApiUrl)
    toast.success("QR Code generated successfully!")
  }

  const copyToClipboard = () => {
    if (!selectedResidence) return

    const requestUrl = `${baseUrl}/tenant/qr-request?residence=${encodeURIComponent(selectedResidence)}`
    navigator.clipboard.writeText(requestUrl)
    toast.success("URL copied to clipboard!")
  }

  const downloadQRCode = () => {
    if (!qrCodeUrl) return

    const link = document.createElement("a")
    link.href = qrCodeUrl
    link.download = `qr-code-${selectedResidence.toLowerCase().replace(/\s+/g, "-")}.png`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("QR Code downloaded!")
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <QrCode className="h-5 w-5" />
          QR Code Generator
        </CardTitle>
        <CardDescription>Generate QR codes for maintenance request forms</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Select Residence</label>
          <Select value={selectedResidence} onValueChange={setSelectedResidence}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a residence" />
            </SelectTrigger>
            <SelectContent>
              {residences.map((residence) => (
                <SelectItem key={residence.value} value={residence.value}>
                  {residence.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button onClick={generateQRCode} className="w-full" disabled={!selectedResidence}>
          Generate QR Code
        </Button>

        {qrCodeUrl && (
          <div className="space-y-4">
            <div className="flex justify-center">
              <img
                src={qrCodeUrl || "/placeholder.svg"}
                alt={`QR Code for ${selectedResidence}`}
                className="border rounded-lg"
              />
            </div>

            <div className="text-center">
              <p className="text-sm text-gray-600 mb-2">
                QR Code for: <strong>{selectedResidence}</strong>
              </p>
              <p className="text-xs text-gray-500 break-all">
                {`${baseUrl}/tenant/qr-request?residence=${encodeURIComponent(selectedResidence)}`}
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={copyToClipboard} variant="outline" className="flex-1">
                <Copy className="h-4 w-4 mr-2" />
                Copy URL
              </Button>
              <Button onClick={downloadQRCode} variant="outline" className="flex-1">
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
