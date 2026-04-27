/**
 * Offline Store using IndexedDB
 * Stores pending actions when offline, syncs when back online.
 */

const DB_NAME = 'election_assistant_offline';
const DB_VERSION = 1;
const STORE_NAME = 'pending_actions';

const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const storePendingAction = async (action) => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.add({ ...action, timestamp: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getPendingActions = async () => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const clearPendingActions = async () => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

/**
 * Sync engine — replays pending actions when online.
 */
export const syncPendingActions = async (apiClient) => {
  if (!navigator.onLine) return;

  const actions = await getPendingActions();
  if (actions.length === 0) return;

  for (const action of actions) {
    try {
      switch (action.type) {
        case 'chat':
          await apiClient.sendChat(action.data.query, action.data.sessionId);
          break;
        case 'workflow_advance':
          await apiClient.advanceWorkflow(action.data.workflowId, action.data.stepData);
          break;
        default:
          console.warn('Unknown offline action type:', action.type);
      }
    } catch (err) {
      console.error('Failed to sync action:', err);
      return; // Stop on first failure, retry later
    }
  }

  await clearPendingActions();
  console.log(`Synced ${actions.length} pending actions`);
};

// Auto-sync when coming back online
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    import('./api.js').then(({ default: api }) => syncPendingActions(api));
  });
}
