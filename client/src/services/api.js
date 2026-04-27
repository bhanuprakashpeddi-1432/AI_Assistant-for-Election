const API_BASE = 'http://localhost:5000/api';

/**
 * Centralized API client with JWT token management.
 */
class ApiClient {
  constructor() {
    this.token = localStorage.getItem('auth_token');
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('auth_token', token);
    else localStorage.removeItem('auth_token');
  }

  getToken() {
    return this.token || localStorage.getItem('auth_token');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    const token = this.getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { ...options, headers });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        this.setToken(null);
        window.dispatchEvent(new CustomEvent('auth:expired'));
      }
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }

  // Auth
  register(body) { return this.request('/auth/register', { method: 'POST', body: JSON.stringify(body) }); }
  login(email, password) { return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); }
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
}

const api = new ApiClient();
export default api;
