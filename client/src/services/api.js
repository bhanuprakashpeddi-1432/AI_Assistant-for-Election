const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Centralized API client with JWT token management and automatic refresh.
 */
class ApiClient {
  constructor() {
    this.token = localStorage.getItem('auth_token');
    this.refreshToken = localStorage.getItem('refresh_token');
    this._refreshPromise = null; // Prevent duplicate refresh requests
  }

  setTokens(accessToken, refreshToken) {
    this.token = accessToken;
    this.refreshToken = refreshToken;
    if (accessToken) localStorage.setItem('auth_token', accessToken);
    else localStorage.removeItem('auth_token');
    if (refreshToken) localStorage.setItem('refresh_token', refreshToken);
    else localStorage.removeItem('refresh_token');
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('auth_token', token);
    else {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token');
      this.refreshToken = null;
    }
  }

  getToken() {
    return this.token || localStorage.getItem('auth_token');
  }

  /**
   * Attempt to refresh the access token using the refresh token.
   * Deduplicates concurrent refresh attempts.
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

  // Auth
  async register(body) {
    const data = await this.request('/auth/register', { method: 'POST', body: JSON.stringify(body) });
    if (data.refreshToken) {
      this.setTokens(data.token, data.refreshToken);
    }
    return data;
  }
  async login(email, password) {
    const data = await this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (data.refreshToken) {
      this.setTokens(data.token, data.refreshToken);
    }
    return data;
  }
  getProfile() { return this.request('/auth/me'); }
  updateProfile(body) { return this.request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }); }

  // Chat
  sendChat(query, sessionId) { return this.request('/chat', { method: 'POST', body: JSON.stringify({ query, sessionId }) }); }
  getChatHistory() { return this.request('/chat/history'); }

  // Elections (public)
  getElections() { return this.request('/elections'); }

  // Workflows
  getWorkflows() { return this.request('/workflows'); }
  getWorkflow(id) { return this.request(`/workflows/${id}`); }
  startWorkflow(id) { return this.request(`/workflows/${id}/start`, { method: 'POST' }); }
  advanceWorkflow(id, stepData) { return this.request(`/workflows/${id}/progress`, { method: 'PUT', body: JSON.stringify({ stepData }) }); }

  // Notifications
  getNotifications(opts) {
    const params = new URLSearchParams(opts).toString();
    return this.request(`/notifications?${params}`);
  }
  markNotificationRead(id) { return this.request(`/notifications/${id}/read`, { method: 'PUT' }); }

  // Documents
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
  getDocuments() { return this.request('/documents'); }

  // Admin
  getAnalytics() { return this.request('/admin/analytics'); }
  getAdminElections() { return this.request('/admin/elections'); }
  createElection(body) { return this.request('/admin/elections', { method: 'POST', body: JSON.stringify(body) }); }
  getAdminUsers(opts) { const p = new URLSearchParams(opts).toString(); return this.request(`/admin/users?${p}`); }

  // Location
  detectLocation(lat, lng) { return this.request(`/location/detect?lat=${lat}&lng=${lng}`); }
  findBooths(lat, lng, radius) { return this.request(`/location/booths?lat=${lat}&lng=${lng}&radius=${radius || 10}`); }
}

const api = new ApiClient();
export default api;
