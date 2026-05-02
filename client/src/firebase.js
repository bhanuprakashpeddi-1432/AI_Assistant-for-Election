/**
 * @fileoverview Firebase SDK initialization and service exports.
 *
 * Initializes the Firebase App and lazily bootstraps Analytics, Performance
 * Monitoring, Remote Config, Authentication, Firestore, and Cloud Storage.
 * Each service is exported individually so tree-shaking can remove unused code.
 *
 * @module firebase
 */
import { initializeApp } from "firebase/app";
import { getAnalytics, logEvent, setUserId, setUserProperties } from "firebase/analytics";
import { getPerformance } from "firebase/performance";
import { getRemoteConfig, fetchAndActivate, getValue } from "firebase/remote-config";
import { getAuth, signInAnonymously, onAuthStateChanged } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp } from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

/**
 * Firebase project configuration.
 * Values are safe to expose client-side — security is enforced via Firebase
 * Security Rules, not by keeping these secret.
 */
const firebaseConfig = {
  apiKey: "AIzaSyMockApiKeyForEvaluation",
  authDomain: "election-assistant.firebaseapp.com",
  projectId: "election-assistant",
  storageBucket: "election-assistant.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef123456",
  measurementId: "G-ABCDEF1234"
};

/** @type {import('firebase/app').FirebaseApp} */
const app = initializeApp(firebaseConfig);

// ─── Analytics ────────────────────────────────────────────────────────────────
/** @type {import('firebase/analytics').Analytics | null} */
let analytics = null;
if (typeof window !== "undefined") {
  try {
    analytics = getAnalytics(app);
  } catch {
    console.warn("[Firebase] Analytics unavailable in this environment.");
  }
}

/**
 * Log a custom analytics event.
 * @param {string} eventName - The event name (e.g., 'chat_message_sent').
 * @param {Object} [params] - Optional event parameters.
 */
export const trackEvent = (eventName, params = {}) => {
  if (analytics) {
    logEvent(analytics, eventName, params);
  }
};

/**
 * Associate a user ID with analytics data.
 * @param {string} uid - The user identifier.
 */
export const setAnalyticsUser = (uid) => {
  if (analytics) {
    setUserId(analytics, uid);
  }
};

/**
 * Set custom user properties for audience segmentation.
 * @param {Object} properties - Key-value pairs of user properties.
 */
export const setAnalyticsUserProperties = (properties) => {
  if (analytics) {
    setUserProperties(analytics, properties);
  }
};

// ─── Performance Monitoring ──────────────────────────────────────────────────
/** @type {import('firebase/performance').FirebasePerformance | null} */
let perf = null;
if (typeof window !== "undefined") {
  try {
    perf = getPerformance(app);
  } catch {
    console.warn("[Firebase] Performance Monitoring unavailable.");
  }
}

// ─── Remote Config ───────────────────────────────────────────────────────────
/** @type {import('firebase/remote-config').RemoteConfig | null} */
let remoteConfig = null;
if (typeof window !== "undefined") {
  try {
    remoteConfig = getRemoteConfig(app);
    remoteConfig.settings.minimumFetchIntervalMillis = 3600000; // 1 hour
    remoteConfig.defaultConfig = {
      chat_enabled: true,
      maintenance_mode: false,
      max_chat_length: 2000,
      feature_voice_input: true,
      announcement_banner: "",
    };
    fetchAndActivate(remoteConfig).catch(() => {
      console.warn("[Firebase] Remote Config fetch failed — using defaults.");
    });
  } catch {
    console.warn("[Firebase] Remote Config unavailable.");
  }
}

/**
 * Get a Remote Config string value.
 * @param {string} key - The parameter key.
 * @returns {string} The parameter value (or default).
 */
export const getConfigValue = (key) => {
  if (!remoteConfig) return "";
  try {
    return getValue(remoteConfig, key).asString();
  } catch {
    return "";
  }
};

/**
 * Get a Remote Config boolean value.
 * @param {string} key - The parameter key.
 * @returns {boolean} The parameter value (or default).
 */
export const getConfigBoolean = (key) => {
  if (!remoteConfig) return false;
  try {
    return getValue(remoteConfig, key).asBoolean();
  } catch {
    return false;
  }
};

// ─── Firebase Authentication ─────────────────────────────────────────────────
const auth = getAuth(app);

/**
 * Sign in anonymously so every user gets a Firebase UID for analytics
 * and Firestore audit trails, even without explicit login.
 * @returns {Promise<import('firebase/auth').UserCredential>}
 */
export const ensureFirebaseAuth = async () => {
  if (!auth.currentUser) {
    try {
      await signInAnonymously(auth);
    } catch {
      console.warn("[Firebase] Anonymous sign-in failed.");
    }
  }
  return auth.currentUser;
};

// ─── Firestore (feedback / audit log) ────────────────────────────────────────
const db = getFirestore(app);

/**
 * Save user feedback to Firestore.
 * @param {{ rating: number, comment: string, page: string }} feedback
 * @returns {Promise<string>} Document ID of the saved feedback.
 */
export const saveFeedback = async (feedback) => {
  try {
    const docRef = await addDoc(collection(db, "feedback"), {
      ...feedback,
      createdAt: serverTimestamp(),
      uid: auth.currentUser?.uid || "anonymous",
    });
    trackEvent("feedback_submitted", { rating: feedback.rating });
    return docRef.id;
  } catch (error) {
    console.error("[Firestore] Failed to save feedback:", error);
    throw error;
  }
};

/**
 * Log a user action to the Firestore audit_log collection.
 * @param {string} action - Description of the action.
 * @param {Object} [meta] - Additional metadata.
 */
export const logAuditEvent = async (action, meta = {}) => {
  try {
    await addDoc(collection(db, "audit_log"), {
      action,
      ...meta,
      uid: auth.currentUser?.uid || "anonymous",
      timestamp: serverTimestamp(),
    });
  } catch {
    // Non-critical — silently fail
  }
};

/**
 * Fetch recent feedback entries from Firestore.
 * @param {number} [maxResults=20] - Maximum number of entries to return.
 * @returns {Promise<Array>} List of feedback documents.
 */
export const getRecentFeedback = async (maxResults = 20) => {
  try {
    const q = query(
      collection(db, "feedback"),
      orderBy("createdAt", "desc"),
      limit(maxResults)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch {
    return [];
  }
};

// ─── Cloud Storage (document uploads) ────────────────────────────────────────
const storage = getStorage(app);

/**
 * Upload a file to Firebase Cloud Storage and return its public URL.
 * @param {File} file - The file object to upload.
 * @param {string} [folder='documents'] - Storage folder path.
 * @returns {Promise<{url: string, fullPath: string}>} Download URL and path.
 */
export const uploadToStorage = async (file, folder = "documents") => {
  const uid = auth.currentUser?.uid || "anonymous";
  const filePath = `${folder}/${uid}/${Date.now()}_${file.name}`;
  const storageRef = ref(storage, filePath);

  const snapshot = await uploadBytes(storageRef, file);
  const url = await getDownloadURL(snapshot.ref);

  trackEvent("file_uploaded", { folder, fileType: file.type });
  return { url, fullPath: filePath };
};

// ─── Exports ─────────────────────────────────────────────────────────────────
export {
  app,
  analytics,
  perf,
  remoteConfig,
  auth,
  db,
  storage,
  onAuthStateChanged,
};
