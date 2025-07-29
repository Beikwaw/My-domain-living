"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Mail, MapPin, ExternalLink } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function ContactPage() {
  const [activeTab, setActiveTab] = useState("salt-river")

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center text-gray-400 hover:text-white">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="flex justify-center items-center gap-6 mb-6">
              <Image src="/my-domain-logo.png" alt="My Domain Logo" width={120} height={120} className="mx-auto" />
              <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={200} height={120} className="mx-auto" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold">Contact Support</h1>
            <p className="text-gray-400 mt-2">Get in touch with the support team at your residence</p>
          </div>

          <Tabs defaultValue="salt-river" onValueChange={setActiveTab} className="space-y-8">
            <TabsList className="grid grid-cols-3 w-full bg-gray-800">
              <TabsTrigger value="salt-river" className="data-[state=active]:bg-red-600">
                My Domain Salt River
              </TabsTrigger>
              <TabsTrigger value="observatory" className="data-[state=active]:bg-red-600">
                My Domain Observatory
              </TabsTrigger>
              <TabsTrigger value="newground" className="data-[state=active]:bg-red-600">
                Newground Living
              </TabsTrigger>
            </TabsList>

            <TabsContent value="salt-river" className="space-y-6">
              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">My Domain Salt River</h2>
                <p className="text-gray-400 mb-6">
                  For any residence-related issues, please contact the administration team:
                </p>

                <div className="grid grid-cols-1 gap-6">
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle>Salt River Administration</CardTitle>
                      <CardDescription className="text-gray-400">Main contact for all inquiries</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => window.open("mailto:saltadmin@mydomainliving.co.za")}
                      >
                        <Mail className="mr-2 h-4 w-4 text-red-500" />
                        saltadmin@mydomainliving.co.za
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">Residence Address</h2>
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 text-red-500 mr-2 mt-1" />
                  <div>
                    <p>364 Victoria Rd, Salt River, Cape Town, 7925</p>
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => window.open("https://www.mydomainliving.co.za/salt-river", "_blank")}
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        View Accommodation
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="observatory" className="space-y-6">
              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">My Domain Observatory</h2>
                <p className="text-gray-400 mb-6">
                  For any residence-related issues, please contact the administration team:
                </p>

                <div className="grid grid-cols-1 gap-6">
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle>Observatory Administration</CardTitle>
                      <CardDescription className="text-gray-400">Main contact for all inquiries</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => window.open("mailto:obsadmin@mydomainliving.co.za")}
                      >
                        <Mail className="mr-2 h-4 w-4 text-red-500" />
                        obsadmin@mydomainliving.co.za
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">Residence Address</h2>
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 text-red-500 mr-2 mt-1" />
                  <div>
                    <p>1 Seymour St, Observatory, Cape Town, 7925</p>
                    <div className="mt-3">
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => window.open("https://www.mydomainliving.co.za/observatory", "_blank")}
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        View Accommodation
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="newground" className="space-y-6">
              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">Newground Student Living</h2>
                <p className="text-gray-400 mb-6">For any residence-related issues, please contact the rentals team:</p>

                <div className="grid grid-cols-1 gap-6">
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle>Newground Rentals</CardTitle>
                      <CardDescription className="text-gray-400">Main contact for all inquiries</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Button
                        variant="outline"
                        className="w-full justify-start"
                        onClick={() => window.open("mailto:rentals@newgroundsliving.co.za")}
                      >
                        <Mail className="mr-2 h-4 w-4 text-red-500" />
                        rentals@newgroundsliving.co.za
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
                <h2 className="text-xl font-bold mb-4">Contact Information</h2>
                <div className="text-gray-400">
                  <p>For specific address and location information, please contact the rentals team directly.</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="mt-12 text-center">
            <p className="text-gray-400 mb-4">Need to report a maintenance issue?</p>
            <Button asChild className="bg-red-600 hover:bg-red-700">
              <Link href="/tenant/request">Submit Maintenance Request</Link>
            </Button>
          </div>
        </div>
      </div>

      <footer className="py-6 border-t border-gray-800 mt-12">
        <div className="container mx-auto px-4 text-center text-gray-400">
          <p>&copy; {new Date().getFullYear()} RezTek & My Domain. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
