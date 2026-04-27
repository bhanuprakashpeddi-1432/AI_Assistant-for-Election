import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useI18n } from '../../contexts/I18nContext.jsx';
import { LogIn, Eye, EyeOff, Mail, Lock, User, Phone } from 'lucide-react';

const AuthForms = ({ onClose, initialMode = 'login' }) => {
  const [isLogin, setIsLogin] = useState(initialMode === 'login');
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const { t } = useI18n();

  const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await login(formData.email, formData.password);
      } else {
        if (formData.password.length < 8) { setError('Password must be at least 8 characters.'); setLoading(false); return; }
        await register(formData);
      }
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '12px 12px 12px 44px', fontFamily: 'var(--font-sans)', fontSize: 14,
    border: '1.5px solid #c8bfaf', borderRadius: 4, background: '#fff', color: 'var(--color-foreground)',
    outline: 'none', transition: 'border-color 0.2s',
  };

  const iconStyle = { position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--color-subtle)' };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(26,43,60,0.5)', backdropFilter: 'blur(4px)' }}>
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 0, animation: 'slideIn 0.3s ease' }}>
        {/* Header */}
        <div style={{ padding: '24px 28px 20px', borderBottom: '1px solid #ddd6c8', background: 'var(--color-parchment)' }}>
          <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: 22, fontWeight: 700, color: 'var(--color-navy)', margin: 0 }}>
            {isLogin ? t('loginTitle') : t('registerTitle')}
          </h2>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '24px 28px 28px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && (
            <div className="toast toast-error" style={{ fontSize: 13, padding: '10px 14px' }}>
              {error}
            </div>
          )}

          {!isLogin && (
            <div style={{ position: 'relative' }}>
              <User size={18} style={iconStyle} />
              <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder={t('name')} required style={inputStyle} aria-label={t('name')} />
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <Mail size={18} style={iconStyle} />
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder={t('email')} required style={inputStyle} aria-label={t('email')} />
          </div>

          <div style={{ position: 'relative' }}>
            <Lock size={18} style={iconStyle} />
            <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder={t('password')} required minLength={8} style={{ ...inputStyle, paddingRight: 44 }} aria-label={t('password')} />
            <button type="button" onClick={() => setShowPassword(p => !p)} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-subtle)', padding: 4, minHeight: 'unset', minWidth: 'unset' }} aria-label="Toggle password visibility">
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {!isLogin && (
            <div style={{ position: 'relative' }}>
              <Phone size={18} style={iconStyle} />
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder={`${t('phone')} (optional)`} style={inputStyle} aria-label={t('phone')} />
            </div>
          )}

          <button type="submit" className="btn-send" disabled={loading} style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15, fontWeight: 600, marginTop: 4 }}>
            <LogIn size={18} />
            {loading ? t('loading') : (isLogin ? t('login') : t('register'))}
          </button>

          <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--color-muted-fg)', fontFamily: 'var(--font-sans)' }}>
            {isLogin ? t('noAccount') : t('hasAccount')}{' '}
            <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} style={{ background: 'none', border: 'none', color: 'var(--color-gold)', cursor: 'pointer', fontWeight: 600, fontSize: 13, padding: 0, minHeight: 'unset', minWidth: 'unset', textDecoration: 'underline' }}>
              {isLogin ? t('register') : t('login')}
            </button>
          </div>

          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--color-subtle)', cursor: 'pointer', fontSize: 12, padding: 4, minHeight: 'unset', minWidth: 'unset', textAlign: 'center' }}>
            {t('cancel')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AuthForms;
