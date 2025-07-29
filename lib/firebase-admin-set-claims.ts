// Script to set custom claims for admin users in Firebase
// Usage: Run this script with Node.js after configuring your service account

import * as admin from 'firebase-admin';

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(), // or use your service account key
  });
}

// Map of admin UIDs to their roles and emails
const admins = [
  {
    uid: 'uFRGl0KkqjZn2rPlcibjqoOKsS92',
    email: 'reztekportal@gmail.com',
    role: 'mainAdmin',
  },
  {
    uid: 'sM7luZSCm6dEB0iZdMLytZpkq4o2',
    email: 'rentals@newgroundsliving.co.za',
    role: 'newgroundAdmin',
  },
  {
    uid: 'vtP9wzgCKRZxJVDX8KlKz0lILWD2',
    email: 'saltadmin@mydomainliving.co.za',
    role: 'saltAdmin',
  },
  {
    uid: 'N3Qz1TSqGjUyxLv3bfg7CVme2et1',
    email: 'obsadmin@mydomainliving.co.za',
    role: 'obsAdmin',
  },
];

async function setClaims() {
  for (const adminUser of admins) {
    try {
      await admin.auth().setCustomUserClaims(adminUser.uid, {
        role: adminUser.role,
        admin: true,
        email: adminUser.email,
      });
      console.log(`Set custom claims for ${adminUser.email} (${adminUser.role})`);
    } catch (error) {
      console.error(`Failed to set claims for ${adminUser.email}:`, error);
    }
  }
  process.exit();
}

setClaims(); 