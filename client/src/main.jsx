/**
 * @fileoverview Application entry point.
 *
 * Bootstraps React, imports the global stylesheet, initialises Firebase
 * services (analytics, anonymous auth, performance), and mounts the root
 * App component inside React.StrictMode.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { ensureFirebaseAuth, trackEvent } from './firebase.js'
import App from './App.jsx'

// Bootstrap Firebase anonymous auth for analytics attribution
ensureFirebaseAuth().then(() => {
  trackEvent('app_loaded', { timestamp: new Date().toISOString() });
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
