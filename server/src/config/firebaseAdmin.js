/**
 * @fileoverview Firebase Admin SDK initialization.
 *
 * Initialises the Firebase Admin SDK for server-side operations such as
 * verifying Firebase ID tokens, accessing Firestore, and sending push
 * notifications. On Google Cloud Run, Application Default Credentials (ADC)
 * are automatically available, so no key file is needed.
 *
 * @module config/firebaseAdmin
 */
import admin from 'firebase-admin';
import logger from './logger.js';

let firebaseApp = null;

/**
 * Initialise the Firebase Admin SDK.
 *
 * Uses Application Default Credentials when running on GCP. Falls back
 * to the GOOGLE_APPLICATION_CREDENTIALS env var or a service-account JSON
 * file for local development.
 *
 * @returns {admin.app.App} The initialised Firebase Admin app.
 */
const initFirebaseAdmin = () => {
  if (firebaseApp) return firebaseApp;

  try {
    firebaseApp = admin.initializeApp({
      // ADC is used automatically on Cloud Run
      projectId: process.env.FIREBASE_PROJECT_ID || 'election-assistant',
      storageBucket: process.env.GCS_BUCKET_NAME || 'election-assistant.appspot.com',
    });
    logger.info('[Firebase Admin] Initialised successfully');
  } catch (error) {
    logger.warn(`[Firebase Admin] Initialisation failed: ${error.message}`);
    logger.warn('[Firebase Admin] Firebase features will be disabled');
  }

  return firebaseApp;
};

// Initialise on import
initFirebaseAdmin();

/**
 * Get the Firestore instance from Firebase Admin.
 * @returns {admin.firestore.Firestore | null}
 */
export const getFirestore = () => {
  try {
    return firebaseApp ? admin.firestore() : null;
  } catch {
    return null;
  }
};

/**
 * Get the Firebase Auth instance from Firebase Admin.
 * @returns {admin.auth.Auth | null}
 */
export const getFirebaseAuth = () => {
  try {
    return firebaseApp ? admin.auth() : null;
  } catch {
    return null;
  }
};

/**
 * Get the Firebase Cloud Storage bucket.
 * @returns {admin.storage.Storage | null}
 */
export const getFirebaseStorage = () => {
  try {
    return firebaseApp ? admin.storage() : null;
  } catch {
    return null;
  }
};

/**
 * Verify a Firebase ID token (for optional Firebase Auth integration).
 * @param {string} idToken - The Firebase ID token from the client.
 * @returns {Promise<admin.auth.DecodedIdToken | null>}
 */
export const verifyFirebaseToken = async (idToken) => {
  const auth = getFirebaseAuth();
  if (!auth) return null;

  try {
    return await auth.verifyIdToken(idToken);
  } catch (error) {
    logger.debug(`[Firebase Admin] Token verification failed: ${error.message}`);
    return null;
  }
};

export default firebaseApp;
