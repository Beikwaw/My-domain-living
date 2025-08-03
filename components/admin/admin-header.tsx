import Image from "next/image"
import Link from "next/link"

interface AdminHeaderProps {
  adminData: any
  onLogout: () => Promise<void>
}

const AdminHeader = ({ adminData, onLogout }: AdminHeaderProps) => {
  return (
    <div className="flex items-center gap-4">
      <Link href="/admin/dashboard" className="flex items-center gap-3">
        <Image src="/reztek-logo-full.png" alt="RezTek Logo" width={80} height={50} />
        <div>
          <span className="text-xl font-bold">RezTek Admin</span>
          <p className="text-xs text-gray-400">Just a Click Away</p>
        </div>
      </Link>
    </div>
  )
}

export default AdminHeader
