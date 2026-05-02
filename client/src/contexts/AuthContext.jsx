/**
 * @fileoverview Authentication context provider.
 *
 * Manages user session state (login, register, logout, profile updates) and
 * exposes an `useAuth` hook for consuming components. Integrates with Firebase
 * Analytics for user attribution and audit logging.
 *
 * @module contexts/AuthContext
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { trackEvent, setAnalyticsUser, setAnalyticsUserProperties, logAuditEvent } from '../firebase.js';

/** @type {React.Context<AuthContextValue | null>} */
const AuthContext = createContext(null);

/**
 * Provides authentication state and methods to the component tree.
 * @param {{ children: React.ReactNode }} props
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Try to restore session on mount
  useEffect(() => {
    const token = api.getToken();
    if (token) {
      api.getProfile()
        .then(data => {
          setUser(data.user);
          // Attribute analytics to this user
          if (data.user?._id) {
            setAnalyticsUser(data.user._id);
            setAnalyticsUserProperties({
              role: data.user.role,
              state: data.user.state || 'unknown',
              language: data.user.preferredLanguage || 'en',
            });
          }
        })
        .catch(() => { api.setToken(null); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  // Listen for token expiry events
  useEffect(() => {
    const handler = () => { setUser(null); };
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, []);

  /**
   * Log in a user with email and password.
   * @param {string} email
   * @param {string} password
   * @returns {Promise<Object>} The authenticated user object.
   */
  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    api.setTokens(data.token, data.refreshToken);
    setUser(data.user);
    // Firebase analytics
    trackEvent('login', { method: 'email' });
    setAnalyticsUser(data.user._id);
    setAnalyticsUserProperties({ role: data.user.role });
    logAuditEvent('user_login', { email: data.user.email });
    return data.user;
  }, []);

  /**
   * Register a new user.
   * @param {Object} body - Registration fields (name, email, password, etc.).
   * @returns {Promise<Object>} The newly created user object.
   */
  const register = useCallback(async (body) => {
    const data = await api.register(body);
    api.setTokens(data.token, data.refreshToken);
    setUser(data.user);
    // Firebase analytics
    trackEvent('sign_up', { method: 'email' });
    setAnalyticsUser(data.user._id);
    logAuditEvent('user_registered', { email: data.user.email });
    return data.user;
  }, []);

  /**
   * Log out the current user and clear tokens.
   */
  const logout = useCallback(() => {
    trackEvent('logout');
    logAuditEvent('user_logout');
    api.setToken(null);
    setUser(null);
  }, []);

  /**
   * Update the current user's profile.
   * @param {Object} body - Fields to update.
   * @returns {Promise<Object>} The updated user object.
   */
  const updateProfile = useCallback(async (body) => {
    const data = await api.updateProfile(body);
    setUser(data.user);
    trackEvent('profile_updated');
    logAuditEvent('profile_updated', { fields: Object.keys(body) });
    return data.user;
  }, []);

  /** @type {AuthContextValue} */
  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Hook to consume the AuthContext.
 * @returns {AuthContextValue}
 * @throws {Error} If used outside of an AuthProvider.
 */
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
