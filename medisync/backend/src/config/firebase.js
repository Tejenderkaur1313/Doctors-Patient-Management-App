const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

let db;
let storage;
let auth;

function initializeFirebase() {
  if (admin.apps.length > 0) {
    db = admin.firestore();
    storage = admin.storage();
    auth = admin.auth();
    return { db, storage, auth };
  }

  // Load service account from env path or local file
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
    path.join(__dirname, '../../../firebase-service-account.json');

  let credential;
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    credential = admin.credential.cert(serviceAccount);
  } else {
    // Use environment variables for CI / production
    credential = admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    });
  }

  admin.initializeApp({
    credential,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    projectId: process.env.FIREBASE_PROJECT_ID,
  });

  db = admin.firestore();
  storage = admin.storage();
  auth = admin.auth();

  // Enable Firestore offline persistence settings
  db.settings({ ignoreUndefinedProperties: true });

  console.log('[FIREBASE] Initialized successfully');
  return { db, storage, auth };
}

function getDb() {
  if (!db) initializeFirebase();
  return db;
}

function getStorage() {
  if (!storage) initializeFirebase();
  return storage;
}

function getAuth() {
  if (!auth) initializeFirebase();
  return auth;
}

// Helper: Get Firestore server timestamp
const { FieldValue, Timestamp } = require('firebase-admin/firestore');

module.exports = {
  initializeFirebase,
  getDb,
  getStorage,
  getAuth,
  FieldValue,
  Timestamp,
};
