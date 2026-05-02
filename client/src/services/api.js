/**
 * @fileoverview Centralized API client for the Election Assistant backend.
 *
 * Provides methods for every API endpoint (auth, chat, elections, workflows,
 * notifications, documents, admin, location). Handles JWT access/refresh
 * tokens with automatic renewal on 401 responses.
 *
 * @module services/api
 */

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Centralized API client with JWT token management and automatic refresh.
 */
class ApiClient {
  constructor() {
    /** @type {string|null} Current JWT access token. */
    this.token = typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function'
      ? localStorage.getItem('auth_token')
      : null;
    /** @type {string|null} Current JWT refresh token. */
    this.refreshToken = typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function'
      ? localStorage.getItem('refresh_token')
      : null;
    /** @type {Promise|null} In-flight refresh promise (prevents duplicates). */
    this._refreshPromise = null;
  }

  /**
   * Persist both access and refresh tokens.
   * @param {string|null} accessToken
   * @param {string|null} refreshToken
   */
  setTokens(accessToken, refreshToken) {
    this.token = accessToken;
    this.refreshToken = refreshToken;
    if (accessToken) localStorage.setItem('auth_token', accessToken);
    else localStorage.removeItem('auth_token');
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
    else localStorage.removeItem('refresh_token');
  }

  /**
   * Set (or clear) the access token. Clearing also removes the refresh token.
   * @param {string|null} token
   */
  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('auth_token', token);
    else {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      this.refreshToken = null;
    }
  }

  /**
   * Retrieve the current access token (from memory or localStorage).
   * @returns {string|null}
   */
  getToken() {
    return this.token || localStorage.getItem('auth_token');
  }

  /**
   * Attempt to refresh the access token using the refresh token.
   * Deduplicates concurrent refresh attempts.
   * @returns {Promise<boolean>} Whether the refresh succeeded.
   */
  async attemptRefresh() {
    if (this._refreshPromise) return this._refreshPromise;

    const refreshToken = this.refreshToken || localStorage.getItem('refresh_token');
    if (!refreshToken) return false;

    this._refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
          this.setToken(null);
          window.dispatchEvent(new CustomEvent('auth:expired'));
          return false;
        }

        const data = await res.json();
        this.setTokens(data.token, data.refreshToken);
        return true;
      } catch {
        this.setToken(null);
        window.dispatchEvent(new CustomEvent('auth:expired'));
        return false;
      } finally {
        this._refreshPromise = null;
      }
    })();

    return this._refreshPromise;
  }

  /**
   * Make an authenticated JSON request to the API.
   * @param {string} endpoint - URL path appended to API_BASE.
   * @param {RequestInit} [options={}] - fetch options.
   * @param {boolean} [retried=false] - Whether this is a retry after token refresh.
   * @returns {Promise<Object>} Parsed JSON response.
   * @throws {Error} If the response is not ok.
   */
  async request(endpoint, options = {}, retried = false) {
    const url = `${API_BASE}${endpoint}`;
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { ...options, headers });

    // Handle token expiry with automatic refresh
    if (res.status === 401 && !retried) {
      const data = await res.clone().json().catch(() => ({}));
      if (data.code === 'TOKEN_EXPIRED') {
        const refreshed = await this.attemptRefresh();
        if (refreshed) {
          return this.request(endpoint, options, true);
        }
      }
      this.setToken(null);
      window.dispatchEvent(new CustomEvent('auth:expired'));
      throw new Error(data.error || 'Authentication expired');
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }

  // ─── Auth ────────────────────────────────────────────────────────────

  /**
   * Register a new user account.
   * @param {Object} body - Registration payload.
   * @returns {Promise<{user: Object, token: string, refreshToken: string}>}
   */
  async register(body) {
    const data = await this.request('/auth/register', { method: 'POST', body: JSON.stringify(body) });
    if (data.refreshToken) {
      this.setTokens(data.token, data.refreshToken);
    }
    return data;
  }

  /**
   * Authenticate with email and password.
   * @param {string} email
   * @param {string} password
   * @returns {Promise<{user: Object, token: string, refreshToken: string}>}
   */
  async login(email, password) {
    const data = await this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (data.refreshToken) {
      this.setTokens(data.token, data.refreshToken);
    }
    return data;
  }

  /** @returns {Promise<{user: Object}>} */
  getProfile() { return this.request('/auth/me'); }

  /**
   * Update the authenticated user's profile.
   * @param {Object} body - Profile fields to update.
   * @returns {Promise<{user: Object}>}
   */
  updateProfile(body) { return this.request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }); }

  // ─── Chat ────────────────────────────────────────────────────────────

  /**
   * Send a chat query to the AI assistant.
   * @param {string} query - User's message.
   * @param {string} [sessionId] - Existing session ID for context continuity.
   * @returns {Promise<{response: string, intent: string, sessionId: string}>}
   */
  sendChat(query, sessionId) { return this.request('/chat', { method: 'POST', body: JSON.stringify({ query, sessionId }) }); }

  /** @returns {Promise<{history: Array}>} */
  getChatHistory() { return this.request('/chat/history'); }

  // ─── Elections (public) ──────────────────────────────────────────────

  /** @returns {Promise<{elections: Array}>} */
  getElections() { return this.request('/elections'); }

  // ─── Workflows ───────────────────────────────────────────────────────

  /** @returns {Promise<{workflows: Array}>} */
  getWorkflows() { return this.request('/workflows'); }

  /**
   * Get a specific workflow by ID.
   * @param {string} id - Workflow ID.
   * @returns {Promise<Object>}
   */
  getWorkflow(id) { return this.request(`/workflows/${id}`); }

  /**
   * Start a workflow for the authenticated user.
   * @param {string} id - Workflow ID.
   * @returns {Promise<Object>}
   */
  startWorkflow(id) { return this.request(`/workflows/${id}/start`, { method: 'POST' }); }

  /**
   * Advance to the next step in a workflow.
   * @param {string} id - Workflow ID.
   * @param {Object} [stepData] - Data collected in the current step.
   * @returns {Promise<Object>}
   */
  advanceWorkflow(id, stepData) { return this.request(`/workflows/${id}/progress`, { method: 'PUT', body: JSON.stringify({ stepData }) }); }

  // ─── Notifications ──────────────────────────────────────────────────

  /**
   * Get notifications with pagination.
   * @param {{ page?: number, limit?: number }} opts
   * @returns {Promise<{notifications: Array}>}
   */
  getNotifications(opts) {
    const params = new URLSearchParams(opts).toString();
    return this.request(`/notifications?${params}`);
  }

  /**
   * Mark a notification as read.
   * @param {string} id - Notification ID.
   * @returns {Promise<Object>}
   */
  markNotificationRead(id) { return this.request(`/notifications/${id}/read`, { method: 'PUT' }); }

  // ─── Documents ──────────────────────────────────────────────────────

  /**
   * Upload a document file.
   * @param {File} file - The file to upload.
   * @param {string} type - Document type (e.g., 'voter_id', 'nomination_form').
   * @param {string} [workflowStepId] - Optional associated workflow step.
   * @returns {Promise<{document: Object}>}
   */
  async uploadDocument(file, type, workflowStepId) {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('type', type);
    if (workflowStepId) formData.append('workflowStepId', workflowStepId);

    const url = `${API_BASE}/documents/upload`;
    const headers = {};
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { method: 'POST', headers, body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  }

  /** @returns {Promise<{documents: Array}>} */
  getDocuments() { return this.request('/documents'); }

  // ─── Admin ──────────────────────────────────────────────────────────

  /** @returns {Promise<Object>} Platform analytics summary. */
  getAnalytics() { return this.request('/admin/analytics'); }

  /** @returns {Promise<{elections: Array}>} */
  getAdminElections() { return this.request('/admin/elections'); }

  /**
   * Create a new election (admin only).
   * @param {Object} body - Election data.
   * @returns {Promise<{election: Object}>}
   */
  createElection(body) { return this.request('/admin/elections', { method: 'POST', body: JSON.stringify(body) }); }

  /**
   * List users with pagination (admin only).
   * @param {{ page?: number, limit?: number, role?: string }} opts
   * @returns {Promise<{users: Array, total: number}>}
   */
  getAdminUsers(opts) { const p = new URLSearchParams(opts).toString(); return this.request(`/admin/users?${p}`); }

  // ─── Location ───────────────────────────────────────────────────────

  /**
   * Auto-detect constituency from GPS coordinates.
   * @param {number} lat
   * @param {number} lng
   * @returns {Promise<Object>}
   */
  detectLocation(lat, lng) { return this.request(`/location/detect?lat=${lat}&lng=${lng}`); }

  /**
   * Find nearby polling booths.
   * @param {number} lat
   * @param {number} lng
   * @param {number} [radius=10] - Search radius in km.
   * @returns {Promise<{booths: Array, total: number}>}
   */
  findBooths(lat, lng, radius) { return this.request(`/location/booths?lat=${lat}&lng=${lng}&radius=${radius || 10}`); }
}

/** @type {ApiClient} Singleton API client instance. */
const api = new ApiClient();
export default api;
