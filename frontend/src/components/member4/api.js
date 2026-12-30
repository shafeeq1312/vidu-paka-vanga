// Pure fetch API client (no Axios) for Estate360 AI - Member 4 Module

const API_BASE = import.meta.env.VITE_API_BASE_URL
  ? import.meta.env.VITE_API_BASE_URL.replace(/\/$/, '')
  : '';

export function resolveAssetUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_BASE}${url}`;
}

function buildHeaders(user, extra = {}) {
  const headers = { ...extra };
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('nestview_token') : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const userId = user?._id || user?.id;
  if (userId && !token) {
    headers['x-dev-user-id'] = String(userId);
    headers['x-dev-user-name'] = user.name || '';
    headers['x-dev-user-role'] = user.role || 'buyer';
  }
  return headers;
}

async function request(path, { method = 'GET', body, user, isFormData = false } = {}) {
  const headers = isFormData
    ? buildHeaders(user)
    : buildHeaders(user, { 'Content-Type': 'application/json' });

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = { success: response.ok, message: text || 'Unexpected response.' };
  }

  if (!response.ok) {
    const error = new Error(payload?.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = payload?.code;
    error.details = payload?.errors;
    throw error;
  }

  return payload;
}

export const api = {
  getHealth: () => request('/api/health'),
  getMockProperties: () => request('/api/mock-properties'),

  // AI Interior Design
  generateInteriorPreview: (formData, user) =>
    request('/api/ai/interior-preview', {
      method: 'POST',
      body: formData,
      user,
      isFormData: true,
    }),

  saveDesign: (payload, user) =>
    request('/api/ai/designs', {
      method: 'POST',
      body: payload,
      user,
    }),

  getDesigns: (user) => request('/api/ai/designs', { user }),

  deleteDesign: (id, user) =>
    request(`/api/ai/designs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      user,
    }),

  // Property Enquiries
  createEnquiry: (propertyId, payload, user) =>
    request(`/api/properties/${encodeURIComponent(propertyId)}/enquiries`, {
      method: 'POST',
      body: payload,
      user,
    }),

  getSentEnquiries: (user) => request('/api/enquiries/sent', { user }),

  getReceivedEnquiries: (user) => request('/api/enquiries/received', { user }),

  getEnquiryById: (id, user) =>
    request(`/api/enquiries/${encodeURIComponent(id)}`, { user }),

  updateEnquiryStatus: (id, payload, user) =>
    request(`/api/enquiries/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: payload,
      user,
    }),

  submitPostVisitFeedback: (id, payload, user) =>
    request(`/api/enquiries/${encodeURIComponent(id)}/feedback`, {
      method: 'POST',
      body: payload,
      user,
    }),

  // Notifications
  getNotifications: (user) => request('/api/member4/notifications', { user }),

  markNotificationRead: (id, user) =>
    request(`/api/member4/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      user,
    }),

  markAllNotificationsRead: (user) =>
    request('/api/member4/notifications/read-all', {
      method: 'PATCH',
      user,
    }),
};
