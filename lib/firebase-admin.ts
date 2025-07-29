import { getApps, initializeApp, cert, AppOptions } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"
import { getAuth } from "firebase-admin/auth"
import { getStorage } from "firebase-admin/storage"

// Initialize Firebase Admin based on environment
const initializeFirebaseAdmin = () => {
  // Check if Firebase Admin is already initialized
  if (getApps().length > 0) return;

  try {
    // Use environment variables for Firebase Admin configuration
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
    
    if (!projectId || !clientEmail || !privateKey) {
      console.error("Missing Firebase Admin environment variables");
      throw new Error("Missing Firebase Admin environment variables. Please check your .env.local file.");
    }
    
    console.log("Initializing Firebase Admin with environment variables");
    
    const options: AppOptions = {
      credential: cert({
        projectId,
        clientEmail,
        privateKey
      }),
      storageBucket: "my-domain-student-living.firebasestorage.app",
    };
    
    initializeApp(options);
    console.log("Firebase Admin initialized successfully");
  } catch (error) {
    console.error("Error initializing Firebase Admin:", error);
    throw error;
  }
};

// Initialize Firebase Admin
initializeFirebaseAdmin();

// Export Firebase Admin services
const adminDb = getFirestore();
const adminAuth = getAuth();
const adminStorage = getStorage();

export { adminDb, adminAuth, adminStorage }
