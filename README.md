# My Domain Living

A comprehensive student accommodation management system with role-based admin authentication and maintenance request handling.

## Features

### Admin System
- **Role-based authentication** for different building administrators
- **Main Admin** (reztekportal@gmail.com) - Access to all buildings
- **Building-specific admins** - Access only to their assigned buildings:
  - Observatory Admin (obsadmin@mydomainliving.co.za) - My Domain Observatory
  - Salt River Admin (saltadmin@mydomainliving.co.za) - My Domain Salt River  
  - Newground Admin (rentals@newgroundsliving.co.za) - Newground Living

### Maintenance Requests
- **Tenant submission** of maintenance requests with image uploads
- **Admin dashboard** to view and manage requests by building
- **Status tracking** (Pending, In Progress, Completed)
- **Feedback system** for completed requests

### Tenant Portal
- **Registration and login** system
- **Maintenance request submission** with image attachments
- **Request history** and status tracking
- **Profile management**

## Tech Stack

- **Frontend**: Next.js 15, React, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **Backend**: Firebase (Firestore, Authentication, Storage)
- **Deployment**: Vercel (ready)

## Environment Variables

Create a `.env.local` file with:

```env
# Client-side Firebase configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Server-side Firebase Admin SDK configuration
FIREBASE_ADMIN_PROJECT_ID=your_project_id
FIREBASE_ADMIN_CLIENT_EMAIL=your_client_email
FIREBASE_ADMIN_PRIVATE_KEY="your_private_key"
```

## Installation

```bash
npm install
npm run dev
```

## Admin Access

Visit `/admin/login` to access the admin dashboard with role-based permissions.

## Security

- All Firebase credentials are stored in environment variables
- Role-based access control for admin functions
- Secure session management
- Firestore security rules enforce building-specific access

## License

Private project for My Domain Living student accommodation management.
