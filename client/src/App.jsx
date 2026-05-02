/**
 * @fileoverview Root application component.
 *
 * Manages top-level view routing, election-stage detection, and provider
 * hierarchy (ErrorBoundary → I18n → Auth). Integrates Firebase Analytics
 * for page-view tracking and includes the Firestore-backed FeedbackWidget.
 *
 * @module App
 */
import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { I18nProvider, useI18n } from './contexts/I18nContext.jsx';
import NavigationBar from './components/NavigationBar';
import UniversalStepper from './components/UniversalStepper';
import ElectionDetails from './components/ElectionDetails';
import GoogleMapsBoothFinder from './components/GoogleMapsBoothFinder.jsx';
import ChatInterface from './components/ChatInterface';
import AuthForms from './components/auth/AuthForms.jsx';
import WorkflowView from './components/workflow/WorkflowView.jsx';
import AdminDashboard from './components/admin/AdminDashboard.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import FeedbackWidget from './components/FeedbackWidget.jsx';
import api from './services/api.js';
import { trackEvent } from './firebase.js';

/* ─── Dynamic HTML lang attribute ──────────────────────────────────── */
const DynamicLang = () => {
  const { language } = useI18n();
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return null;
};

/* ─── Determine election stage from real data ──────────────────────── */
const useElectionStage = () => {
  const [stage, setStage] = useState('registration');

  useEffect(() => {
    api.getElections()
      .then(data => {
        const elections = data.elections || [];
        if (elections.length === 0) return;

        const now = new Date();
        const election = elections[0]; // Use first active election

        const regDeadline = new Date(election.registrationDeadline);
        const earlyVoting = election.earlyVotingStart ? new Date(election.earlyVotingStart) : null;
        const electionDay = new Date(election.electionDay);
        const resultsDate = election.resultsDate ? new Date(election.resultsDate) : null;

        if (now < regDeadline) {
          setStage('registration');
        } else if (earlyVoting && now < earlyVoting) {
          setStage('nomination');
        } else if (now < electionDay) {
          setStage('campaigning');
        } else if (resultsDate && now < resultsDate) {
          setStage('polling');
        } else {
          setStage('counting');
        }
      })
      .catch(() => {
        // Default to registration if API fails
      });
  }, []);

  return stage;
};

/* ─── View manager ─────────────────────────────────────────────────── */
const AppContent = () => {
  const [view, setView] = useState('home');
  const [authMode, setAuthMode] = useState(null); // null | 'login' | 'register'
  const { isAuthenticated, isAdmin } = useAuth();
  const currentStage = useElectionStage();

  /** Navigate to a view and log it in Firebase Analytics. */
  const navigateTo = (targetView) => {
    setView(targetView);
    trackEvent('page_view', { page: targetView });
  };

  const goHome = () => navigateTo('home');

  return (
    <div
      className="flex flex-col"
      style={{ minHeight: '100svh', background: 'var(--color-background)', fontFamily: 'var(--font-sans)' }}
    >
      <DynamicLang />

      <NavigationBar
        currentView={view}
        onGoHome={goHome}
        onShowAuth={() => setAuthMode('login')}
        onShowRegister={() => setAuthMode('register')}
        onShowWorkflows={() => isAuthenticated ? navigateTo('workflows') : setAuthMode('login')}
        onShowAdmin={() => isAdmin ? navigateTo('admin') : null}
        onShowNotifications={() => isAuthenticated ? navigateTo('notifications') : setAuthMode('login')}
      />

      <main id="main-content" role="main">
        {view === 'home' && (
          <>
            <UniversalStepper currentStage={currentStage} />

            {/* Decorative divider */}
            <div aria-hidden="true" style={{ height: 1, background: 'linear-gradient(90deg, transparent 15%, #ddd6c8 50%, transparent 85%)' }} />

            <ElectionDetails />
            
            <GoogleMapsBoothFinder />

            <ChatInterface />
          </>
        )}

        {view === 'workflows' && isAuthenticated && (
          <WorkflowView onBack={goHome} />
        )}

        {view === 'admin' && isAdmin && (
          <AdminDashboard onBack={goHome} />
        )}

        {view === 'notifications' && isAuthenticated && (
          <NotificationsPanel onBack={goHome} />
        )}
      </main>

      {authMode && (
        <AuthForms
          initialMode={authMode}
          onClose={() => setAuthMode(null)}
        />
      )}

      {/* Firebase-backed feedback widget */}
      <FeedbackWidget />
    </div>
  );
};

/* ─── Notifications Panel ──────────────────────────────────────────── */
const NotificationsPanel = ({ onBack }) => {
  const [notifications, setNotifications] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    api.getNotifications({ page: 1, limit: 20 })
      .then(data => setNotifications(data.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section aria-label="Notifications" style={{ padding: '24px 20px', maxWidth: 780, margin: '0 auto' }}>
      <button
        onClick={onBack}
        aria-label="Go back to home"
        style={{
          background: 'none', border: 'none', color: 'var(--color-navy)',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 13, fontFamily: 'var(--font-sans)', fontWeight: 600,
          padding: 0, marginBottom: 20, minHeight: 'unset', minWidth: 'unset',
        }}
      >
        ← Back
      </button>

      <h1 style={{
        fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
        color: 'var(--color-navy)', marginBottom: 20,
      }}>
        Notifications
      </h1>

      {loading ? (
        <p style={{ textAlign: 'center', color: 'var(--color-subtle)' }} role="status">Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ padding: '40px 24px', textAlign: 'center', borderRadius: 12 }}>
          <p style={{ fontSize: 14, color: 'var(--color-subtle)' }}>No notifications yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }} role="feed" aria-label="Notification list">
          {notifications.map(n => (
            <article
              key={n._id}
              className="card"
              style={{
                padding: '16px 20px', borderRadius: 10,
                borderLeft: `3px solid ${n.isRead ? '#c8bfaf' : 'var(--color-gold)'}`,
                opacity: n.isRead ? 0.7 : 1,
              }}
            >
              <h2 style={{ fontSize: 14, fontWeight: 600, margin: 0, color: 'var(--color-navy)', fontFamily: 'var(--font-sans)' }}>{n.title}</h2>
              <p style={{ fontSize: 12, color: 'var(--color-muted-fg)', margin: '4px 0 0', fontFamily: 'var(--font-sans)' }}>{n.message}</p>
              <time style={{ fontSize: 10, color: 'var(--color-subtle)', display: 'block', marginTop: 6 }} dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString()}</time>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

/* ─── Root App ─────────────────────────────────────────────────────── */
function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}

export default App;
