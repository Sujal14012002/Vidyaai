const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'vidya_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error('Cannot reach the server. Check your internet connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/auth/login')) window.dispatchEvent(new Event('auth:logout'));
    throw new Error(data.message || `Request failed (${res.status}).`);
  }
  return data;
}

export const api = {
  register: (b) => request('/auth/register', { method: 'POST', body: b }),
  login: (b) => request('/auth/login', { method: 'POST', body: b }),
  me: () => request('/auth/me'),
  updateProfile: (b) => request('/auth/me', { method: 'PUT', body: b }),
  changePassword: (b) => request('/auth/password', { method: 'PUT', body: b }),

  askDoubt: (b) => request('/doubt', { method: 'POST', body: b }),
  solveImage: (form) => request('/image/solve', { method: 'POST', form }),

  chats: () => request('/chats'),
  createChat: (b) => request('/chats', { method: 'POST', body: b || {} }),
  getChat: (id) => request(`/chats/${id}`),
  sendMessage: (id, content) => request(`/chats/${id}/messages`, { method: 'POST', body: { content } }),
  updateChat: (id, b) => request(`/chats/${id}`, { method: 'PATCH', body: b }),
  deleteChat: (id) => request(`/chats/${id}`, { method: 'DELETE' }),

  createQuiz: (b) => request('/learn/quizzes', { method: 'POST', body: b }),
  quizzes: () => request('/learn/quizzes'),
  getQuiz: (id) => request(`/learn/quizzes/${id}`),
  submitQuiz: (id, answers) => request(`/learn/quizzes/${id}/attempts`, { method: 'POST', body: { answers } }),
  deleteQuiz: (id) => request(`/learn/quizzes/${id}`, { method: 'DELETE' }),
  createMaterial: (b) => request('/learn/materials', { method: 'POST', body: b }),
  materials: () => request('/learn/materials'),
  deleteMaterial: (id) => request(`/learn/materials/${id}`, { method: 'DELETE' }),

  history: (type, page) => request(`/history?page=${page || 1}${type ? `&type=${type}` : ''}`),
  deleteHistory: (id) => request(`/history/${id}`, { method: 'DELETE' }),
  stats: () => request('/stats'),
};
