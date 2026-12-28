import admin from 'firebase-admin';

if (!admin.apps.length) {
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  const serviceAccount = encoded ? JSON.parse(encoded) : null;
  const credential = serviceAccount
    ? admin.credential.cert(serviceAccount)
    : admin.credential.applicationDefault();

  admin.initializeApp({
    credential,
    projectId: serviceAccount?.project_id || process.env.FIREBASE_PROJECT_ID,
  });
}

export default admin;
