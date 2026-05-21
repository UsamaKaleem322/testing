import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Get CSRF token from cookies
function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/csrftoken=([^;]+)/);
  return match ? match[1] : null;
}

// Fetch CSRF token from backend (sets cookie)
let csrfFetched = false;
async function ensureCsrfToken() {
  if (csrfFetched || typeof window === 'undefined') return;
  if (!getCsrfToken()) {
    try {
      await axios.get(`${API_BASE}/csrf/`, { withCredentials: true });
    } catch {
      // Silently fail - CSRF cookie may already exist
    }
  }
  csrfFetched = true;
}

api.interceptors.request.use(async (config) => {
  await ensureCsrfToken();
  const csrfToken = getCsrfToken();
  if (csrfToken) {
    config.headers['X-CSRFToken'] = csrfToken;
  }
  return config;
});

// ─── Auth ───
export const authAPI = {
  register: (data: { username: string; email: string; password: string; first_name: string; last_name: string }) =>
    api.post('/auth/register/', data),
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login/', data),
  logout: () => api.post('/auth/logout/'),
  me: () => api.get('/auth/me/'),
};

// ─── Sounds ───
export const soundAPI = {
  list: () => api.get('/sounds/'),
  detail: (id: number) => api.get(`/sounds/${id}/`),
  upload: (formData: FormData) =>
    api.post('/sounds/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  analyze: (id: number) => api.post(`/sounds/${id}/analyze/`),
};

// ─── Stress ───
export const stressAPI = {
  record: (data: { sound: number; stress_before: number; stress_after: number }) =>
    api.post('/stress/record/', data),
  history: () => api.get('/stress/history/'),
};

// ─── Dashboard ───
export const dashboardAPI = {
  stats: () => api.get('/dashboard/'),
};

// ─── ML Model ───
export const modelAPI = {
  train: () => api.post('/model/train/'),
  metrics: () => api.get('/model/metrics/'),
};

export default api;
