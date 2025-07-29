import { getApps, initializeApp, cert, AppOptions } from "firebase-admin/app"
import { getFirestore } from "firebase-admin/firestore"
import { getAuth } from "firebase-admin/auth"
import { getStorage } from "firebase-admin/storage"

// Service account credentials should be loaded from environment variables
// This is just a placeholder to show the structure
const serviceAccountCredentialsPlaceholder = {
  "type": "service_account",
  "project_id": "[PROJECT_ID]",
  "private_key_id": "[PRIVATE_KEY_ID]",
  "private_key": "[PRIVATE_KEY]",
  "client_email": "[CLIENT_EMAIL]",
  "client_id": "[CLIENT_ID]",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "[CLIENT_X509_CERT_URL]",
  "universe_domain": "googleapis.com"
};

// Initialize Firebase Admin based on environment
const initializeFirebaseAdmin = () => {
  // Check if Firebase Admin is already initialized
  if (getApps().length > 0) return;

  try {
    // For production (Vercel) environment - use environment variables
    if (process.env.FIREBASE_ADMIN_PROJECT_ID) {
      console.log("Initializing Firebase Admin with environment variables");
      const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
      const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
      const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n');
      
      if (!projectId || !clientEmail || !privateKey) {
        console.error("Missing Firebase Admin environment variables");
        throw new Error("Missing Firebase Admin environment variables");
      }
      
      const options: AppOptions = {
        credential: cert({
          projectId,
          clientEmail,
          privateKey
        }),
        storageBucket: "my-domain-student-living.appspot.com",
      };
      
      initializeApp(options);
      console.log("Firebase Admin initialized with environment variables");
    } 
    // For local development - use hardcoded service account credentials
    else {
      console.log("Environment variables not found, using hardcoded service account");
      
      try {
        // For local development, load from environment variable or use a local service account file
        // that is not committed to Git
        const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        let serviceAccountCredentials;
        
        if (serviceAccountJson) {
          // Parse the JSON string from environment variable
          serviceAccountCredentials = JSON.parse(serviceAccountJson);
        } else {
          console.error("No service account found in environment variables");
          throw new Error("Firebase Admin service account not found");
        }
        
        initializeApp({
          credential: cert(serviceAccountCredentials as any),
          storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "my-domain-student-living.appspot.com",
        });
        console.log("Firebase Admin initialized with service account from environment");
      } catch (error) {
        console.error("Error initializing Firebase Admin:", error);
        throw error;
      }
    }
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
