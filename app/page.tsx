import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Wrench, Shield, Clock, Users, QrCode, FileText } from "lucide-react"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      {/* Header with RezTek Logo Only */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={150} height={90} />
            <div>
              <h1 className="text-2xl font-bold">RezTek Portal</h1>
              <p className="text-gray-400 text-sm">Student Accommodation Management</p>
            </div>
          </div>
          <Link href="/admin/login">
            <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800">
              Admin Login
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl md:text-6xl font-bold mb-6">
            Welcome to Your
            <span className="text-red-500"> Digital Home</span>
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 mb-8">
            Submit maintenance requests, track progress, and stay connected with your residence management.
          </p>

          {/* Main Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
            <Link href="/tenant/request">
              <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 text-lg">
                <Wrench className="mr-2 h-5 w-5" />
                Submit Maintenance Request
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                size="lg"
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-800 px-8 py-4 text-lg"
              >
                <Users className="mr-2 h-5 w-5" />
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4">
            Powered by <span className="text-red-500">RezTek Technology</span>
          </h3>
          <p className="text-gray-300 text-lg">Advanced maintenance management for student accommodations</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5 text-red-500" />
                Easy Request Submission
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Submit maintenance requests quickly with our streamlined form. No account required - just fill out the
                details and submit.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <QrCode className="mr-2 h-5 w-5 text-red-500" />
                QR Code Access
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Scan QR codes located throughout your residence for instant access to maintenance request forms with
                pre-filled location data.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Clock className="mr-2 h-5 w-5 text-red-500" />
                Real-time Updates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Receive email notifications about your request status and get updates on maintenance progress in
                real-time.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="mr-2 h-5 w-5 text-red-500" />
                Secure & Reliable
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Your requests are securely stored and managed with enterprise-grade security and reliability standards.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Wrench className="mr-2 h-5 w-5 text-red-500" />
                Professional Service
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Our maintenance team provides professional, timely service to ensure your living experience is
                comfortable and hassle-free.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="mr-2 h-5 w-5 text-red-500" />
                24/7 Support
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Emergency maintenance support available around the clock. Contact your residence front desk for
                immediate assistance.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Residences Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h3 className="text-3xl font-bold mb-4">Our Residences</h3>
          <p className="text-gray-300 text-lg">Premium student accommodation across Cape Town</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="text-red-500">My Domain Salt River</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Modern student accommodation in the heart of Salt River, close to UCT and other major institutions.
              </CardDescription>
              <div className="mt-4">
                <p className="text-sm text-gray-400">Admin: saltadmin@mydomainliving.co.za</p>
                <p className="text-sm text-gray-400">Front Desk: 068 204 0814</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="text-red-500">My Domain Observatory</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Contemporary living spaces in Observatory, perfectly located for students and young professionals.
              </CardDescription>
              <div className="mt-4">
                <p className="text-sm text-gray-400">Admin: obsadmin@mydomainliving.co.za</p>
                <p className="text-sm text-gray-400">Front Desk: 068 204 0814</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700 text-white">
            <CardHeader>
              <CardTitle className="text-red-500">Newground Living</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-gray-300">
                Premium accommodation with state-of-the-art facilities and modern amenities for comfortable living.
              </CardDescription>
              <div className="mt-4">
                <p className="text-sm text-gray-400">Admin: rentals@newgroundsliving.co.za</p>
                <p className="text-sm text-gray-400">Front Desk: 068 204 0814</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="bg-gray-800 rounded-lg p-8 border border-gray-700">
          <h3 className="text-2xl font-bold mb-4">Need Maintenance Assistance?</h3>
          <p className="text-gray-300 mb-6">Submit your request now and our team will get back to you promptly.</p>
          <Link href="/tenant/request">
            <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white px-8 py-4">
              <Wrench className="mr-2 h-5 w-5" />
              Submit Request Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="container mx-auto px-4 py-8 border-t border-gray-800">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-4 mb-4 md:mb-0">
            <div>
              <p className="text-sm text-gray-400">© 2024 RezTek Technology</p>
              <p className="text-xs text-gray-500">Student Accommodation Management</p>
            </div>
          </div>
          <div className="flex flex-col space-y-2">
            <Link href="/contact" className="text-gray-400 hover:text-white text-sm">
              Contact
            </Link>
            <Link href="/admin/login" className="text-gray-400 hover:text-white text-sm">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
