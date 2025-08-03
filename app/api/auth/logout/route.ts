import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function POST() {
  // Clear the session cookie - await cookies() in Next.js 13+
  const cookiesStore = await cookies()
  cookiesStore.set({
    name: "session",
    value: "",
    maxAge: 0,
    path: "/",
  })

  return NextResponse.json({ success: true }, { status: 200 })
}
