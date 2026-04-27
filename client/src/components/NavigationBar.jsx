import React from 'react';
import { Globe, ChevronDown, LogIn, LogOut, UserPlus, Bell, LayoutDashboard, ClipboardList, Home } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useI18n } from '../contexts/I18nContext.jsx';

const LANGUAGES = [
  { code: 'en', label: 'English',  flag: '🇬🇧' },
  { code: 'hi', label: 'हिंदी',     flag: '🇮🇳' },
  { code: 'te', label: 'తెలుగు',    flag: '🇮🇳' },
];

const NavigationBar = ({ onShowAuth, onShowRegister, onShowWorkflows, onShowAdmin, onShowNotifications, onGoHome, currentView }) => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();

  const navBtn = (active) => ({
    background: active ? 'rgba(184,148,63,0.22)' : 'rgba(255,255,255,0.06)',
    border: `1.5px solid ${active ? 'var(--color-gold)' : 'rgba(184,148,63,0.35)'}`,
    borderRadius: 6, color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-sans)',
    fontSize: 13, fontWeight: 500, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6,
    transition: 'all 0.25s ease', minHeight: 40, minWidth: 'unset', textDecoration: 'none',
  });

  return (
    <header className="sticky top-0 z-50" style={{ background: 'var(--color-navy)', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}>
      {/* Gold accent stripe */}
      <div style={{ height: 3, background: 'linear-gradient(90deg, transparent 5%, var(--color-gold-light) 30%, var(--color-gold) 50%, var(--color-gold-light) 70%, transparent 95%)' }} />

      <div className="mx-auto px-4 sm:px-6 flex items-center justify-between" style={{ maxWidth: 1120, height: 64 }}>
        {/* Brand (clickable → home) */}
        <button
          onClick={onGoHome}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, padding: 0, minHeight: 'unset', minWidth: 'unset' }}
          aria-label="Go to home page"
        >
          <div
            aria-hidden="true"
            style={{
              width: 40, height: 40, borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(184,148,63,0.25), rgba(184,148,63,0.08))',
              border: '1.5px solid var(--color-gold)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 20, color: 'var(--color-gold-light)',
            }}
          >
            ⚖
          </div>
          <div style={{ textAlign: 'left' }}>
            <p style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: '#fff', margin: 0, lineHeight: 1.2 }}>
              {t('appTitle')}
            </p>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 9, color: 'var(--color-gold-light)', letterSpacing: '0.14em', textTransform: 'uppercase', margin: 0 }}>
              {t('appSubtitle')}
            </p>
          </div>
        </button>

        {/* Right actions */}
        <div className="flex items-center gap-2" style={{ flexWrap: 'nowrap' }}>
          {/* Home */}
          {currentView !== 'home' && (
            <button onClick={onGoHome} style={navBtn(false)} title="Home">
              <Home size={15} />
              <span className="hidden md:inline">Home</span>
            </button>
          )}

          {/* Workflows */}
          {isAuthenticated && (
            <button onClick={onShowWorkflows} style={navBtn(currentView === 'workflows')} title={t('workflows')}>
              <ClipboardList size={15} />
              <span className="hidden md:inline">{t('workflows')}</span>
            </button>
          )}

          {/* Admin */}
          {isAdmin && (
            <button onClick={onShowAdmin} style={navBtn(currentView === 'admin')} title={t('dashboard')}>
              <LayoutDashboard size={15} />
              <span className="hidden md:inline">Admin</span>
            </button>
          )}

          {/* Notifications */}
          {isAuthenticated && (
            <button onClick={onShowNotifications} style={{ ...navBtn(currentView === 'notifications'), padding: '8px 10px' }} title={t('notifications')}>
              <Bell size={15} />
            </button>
          )}

          {/* Language */}
          <div className="relative flex items-center gap-1">
            <Globe style={{ width: 15, height: 15, color: 'var(--color-gold-light)', flexShrink: 0 }} aria-hidden="true" />
            <div className="relative">
              <select
                value={language}
                onChange={e => setLanguage(e.target.value)}
                aria-label={t('selectLanguage')}
                className="appearance-none cursor-pointer pr-7 pl-2 py-1 rounded"
                style={{
                  background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(184,148,63,0.4)',
                  color: '#fff', fontFamily: 'var(--font-sans)', fontSize: 12, minHeight: 36,
                }}
              >
                {LANGUAGES.map(l => (
                  <option key={l.code} value={l.code} style={{ background: 'var(--color-navy)', color: '#fff' }}>
                    {l.flag} {l.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, color: 'var(--color-gold-light)', pointerEvents: 'none' }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 28, background: 'rgba(184,148,63,0.3)', margin: '0 4px' }} />

          {/* Auth buttons */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span style={{ fontSize: 12, color: 'var(--color-gold-light)', fontFamily: 'var(--font-sans)', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </span>
              <button onClick={logout} style={{ ...navBtn(false), padding: '8px 10px', borderColor: 'rgba(192,57,43,0.5)' }} title={t('logout')}>
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={onShowAuth}
                style={{ ...navBtn(false), background: 'rgba(184,148,63,0.15)', borderColor: 'var(--color-gold)' }}
              >
                <LogIn size={15} />
                <span className="hidden sm:inline">{t('login')}</span>
              </button>
              <button
                onClick={onShowRegister}
                style={{ ...navBtn(false), background: 'var(--color-gold)', borderColor: 'var(--color-gold)', color: 'var(--color-navy)', fontWeight: 600 }}
              >
                <UserPlus size={15} />
                <span className="hidden sm:inline">{t('register')}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Bottom gold line */}
      <div style={{ height: 2, background: 'linear-gradient(90deg, transparent 10%, var(--color-gold) 50%, transparent 90%)', opacity: 0.5 }} />
    </header>
  );
};

export default NavigationBar;
