// public/js/api.js
// Client API service for MessMeter (portable relative /api base + admin bearer token support)

const API_BASE = '/api';

const api = {
  getAdminToken() {
    return sessionStorage.getItem('messmeter_admin_token') || '';
  },

  setAdminToken(token) {
    if (token) {
      sessionStorage.setItem('messmeter_admin_token', token);
    } else {
      sessionStorage.removeItem('messmeter_admin_token');
    }
  },

  async request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = this.getAdminToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });

    const data = await res.json().catch(() => ({ success: false, error: 'Invalid server response' }));
    if (res.status === 401 && path !== '/auth/admin-login' && path !== '/auth/student-login') {
      // Token expired or missing
      this.setAdminToken('');
    }
    return data;
  },

  // --- Auth ---
  studentLogin(identifier, password = '') {
    return this.request('/auth/student-login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
  },

  studentRegister(data) {
    return this.request('/auth/student-register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  adminRegister(data) {
    return this.request('/auth/admin-register', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  adminLogin(username, password) {
    return this.request('/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
  },

  demoAdminLogin() {
    return this.request('/auth/demo-admin', { method: 'POST' });
  },

  logoutAdmin() {
    return this.request('/auth/logout', { method: 'POST' });
  },

  checkSession() {
    return this.request('/auth/session');
  },

  // --- Simulation State ---
  getSimulation() {
    return this.request('/simulation');
  },

  updateSimulation(data) {
    return this.request('/simulation', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // --- Menu (Read + Admin CRUD) ---
  getWeeklyMenu() {
    return this.request('/menu');
  },

  getTodayMenu() {
    return this.request('/menu/today');
  },

  createMenuItem(data) {
    return this.request('/menu', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateMenuItem(id, data) {
    return this.request(`/menu/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  deleteMenuItem(id) {
    return this.request(`/menu/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // --- Students ---
  getStudents() {
    return this.request('/students');
  },

  getStudent(id) {
    return this.request(`/students/${encodeURIComponent(id)}`);
  },

  // --- Opt-Outs ---
  getOptOuts(filters = {}) {
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    const params = new URLSearchParams(clean);
    return this.request(`/optouts?${params.toString()}`);
  },

  submitOptOut(data) {
    return this.request('/optouts', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  cancelOptOut(data) {
    return this.request('/optouts', {
      method: 'DELETE',
      body: JSON.stringify(data)
    });
  },

  // --- Headcount & Kitchen Scaling ---
  getHeadcount(day, shift) {
    const params = new URLSearchParams({ ...(day && { day }), ...(shift && { shift }) });
    return this.request(`/headcount?${params.toString()}`);
  },

  // --- Turnstile Pass Verification ---
  verifyPass(rollNumber, day, shift) {
    return this.request('/verify-pass', {
      method: 'POST',
      body: JSON.stringify({ rollNumber, day, shift })
    });
  },

  // --- Food Waste Logging & Insights ---
  getWasteLogs() {
    return this.request('/waste-logs');
  },

  submitWasteLog(data) {
    return this.request('/waste-logs', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  getWasteInsights() {
    return this.request('/waste-insights');
  },

  // --- Food Inventory ---
  getInventory() {
    return this.request('/inventory');
  },

  addInventoryItem(data) {
    return this.request('/inventory', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateInventoryItem(id, data) {
    return this.request(`/inventory/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  deleteInventoryItem(id) {
    return this.request(`/inventory/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  deductScaledMealInventory(day, shift) {
    return this.request('/inventory/deduct-meal', {
      method: 'POST',
      body: JSON.stringify({ day, shift })
    });
  },

  // --- Complaints ---
  getComplaints(filters = {}) {
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== ''));
    const params = new URLSearchParams(clean);
    return this.request(`/complaints?${params.toString()}`);
  },

  submitComplaint(data) {
    return this.request('/complaints', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  updateComplaint(id, data) {
    return this.request(`/complaints/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  },

  // --- Announcements ---
  getAnnouncements(audience = 'all') {
    return this.request(`/announcements?audience=${encodeURIComponent(audience)}`);
  },

  createAnnouncement(data) {
    return this.request('/announcements', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  deleteAnnouncement(id) {
    return this.request(`/announcements/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  // --- Analytics ---
  getAnalytics() {
    return this.request('/analytics');
  },

  // --- Dish Ratings ---
  getRatings(studentId = '') {
    const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : '';
    return this.request(`/ratings${query}`);
  },

  submitRating(data) {
    return this.request('/ratings', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // --- Polling ---
  getPoll() {
    return this.request('/poll');
  },

  votePoll(pollId, optionId, studentId) {
    return this.request('/poll/vote', {
      method: 'POST',
      body: JSON.stringify({ pollId, optionId, studentId })
    });
  },

  // --- NGO Beacon ---
  getBeaconData() {
    return this.request('/beacon');
  },

  triggerBeacon(data) {
    return this.request('/beacon/trigger', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  // --- Hackathon Demo Actions ---
  runDemoScenario() {
    return this.request('/demo/run', { method: 'POST' });
  },

  resetDatabase() {
    return this.request('/demo/reset', { method: 'POST' });
  }
};
