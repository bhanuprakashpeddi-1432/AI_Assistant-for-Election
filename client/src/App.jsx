import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { I18nProvider } from './contexts/I18nContext.jsx';
import NavigationBar from './components/NavigationBar';
import UniversalStepper from './components/UniversalStepper';
import ElectionDetails from './components/ElectionDetails';
import ChatInterface from './components/ChatInterface';
import AuthForms from './components/auth/AuthForms.jsx';
import WorkflowView from './components/workflow/WorkflowView.jsx';
import AdminDashboard from './components/admin/AdminDashboard.jsx';
import api from './services/api.js';

/* ─── View manager ─────────────────────────────────────────────────── */
const AppContent = () => {
  const [view, setView] = useState('home');
  const [authMode, setAuthMode] = useState(null); // null | 'login' | 'register'
  const { isAuthenticated, isAdmin } = useAuth();
  const currentStage = 'nomination';

  const goHome = () => setView('home');

  return (
    <div
      className="flex flex-col"
      style={{ minHeight: '100svh', background: 'var(--color-background)', fontFamily: 'var(--font-sans)' }}
    >
      <NavigationBar
        currentView={view}
        onGoHome={goHome}
        onShowAuth={() => setAuthMode('login')}
        onShowRegister={() => setAuthMode('register')}
        onShowWorkflows={() => isAuthenticated ? setView('workflows') : setAuthMode('login')}
        onShowAdmin={() => isAdmin ? setView('admin') : null}
        onShowNotifications={() => isAuthenticated ? setView('notifications') : setAuthMode('login')}
      />

      {view === 'home' && (
        <>
          <UniversalStepper currentStage={currentStage} />

          {/* Decorative divider */}
          <div style={{ height: 1, background: 'linear-gradient(90deg, transparent 15%, #ddd6c8 50%, transparent 85%)' }} />

          <ElectionDetails />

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

      {authMode && (
        <AuthForms
          initialMode={authMode}
          onClose={() => setAuthMode(null)}
        />
      )}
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
    <div style={{ padding: '24px 20px', maxWidth: 780, margin: '0 auto' }}>
      <button
        onClick={onBack}
        style={{
          background: 'none', border: 'none', color: 'var(--color-navy)',
          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 13, fontFamily: 'var(--font-sans)', fontWeight: 600,
          padding: 0, marginBottom: 20, minHeight: 'unset', minWidth: 'unset',
        }}
      >
        ← Back
      </button>

      <h2 style={{
        fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700,
        color: 'var(--color-navy)', marginBottom: 20,
      }}>
        Notifications
      </h2>

      {loading ? (
        <p style={{ textAlign: 'center', color: 'var(--color-subtle)' }}>Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="card" style={{ padding: '40px 24px', textAlign: 'center', borderRadius: 12 }}>
          <p style={{ fontSize: 14, color: 'var(--color-subtle)' }}>No notifications yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {notifications.map(n => (
            <div
              key={n._id}
              className="card"
              style={{
                padding: '16px 20px', borderRadius: 10,
                borderLeft: `3px solid ${n.isRead ? '#c8bfaf' : 'var(--color-gold)'}`,
                opacity: n.isRead ? 0.7 : 1,
              }}
            >
              <h4 style={{ fontSize: 14, fontWeight: 600, margin: 0, color: 'var(--color-navy)', fontFamily: 'var(--font-sans)' }}>{n.title}</h4>
              <p style={{ fontSize: 12, color: 'var(--color-muted-fg)', margin: '4px 0 0', fontFamily: 'var(--font-sans)' }}>{n.message}</p>
              <p style={{ fontSize: 10, color: 'var(--color-subtle)', margin: '6px 0 0' }}>{new Date(n.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─── Root App ─────────────────────────────────────────────────────── */
function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </I18nProvider>
  );
}

export default App;
