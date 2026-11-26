import { apiRequest } from './client';

export const authService = {
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: credentials, auth: false }),
  register: (details) => apiRequest('/auth/register', { method: 'POST', body: details, auth: false }),
  me: () => apiRequest('/auth/me'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' })
};

export const productService = {
  list: (search = '') => apiRequest(`/products?limit=100${search ? `&search=${encodeURIComponent(search)}` : ''}`),
  create: (product) => apiRequest('/products', { method: 'POST', body: product }),
  update: ({ id, version, ...fields }) => apiRequest(`/products/${id}`, {
    method: 'PATCH',
    body: { ...fields, version }
  }),
  remove: (id) => apiRequest(`/products/${id}`, { method: 'DELETE' })
};

export const saleService = {
  list: () => apiRequest('/sales?limit=100'),
  create: (sale) => apiRequest('/sales', { method: 'POST', body: sale })
};

export const reportService = {
  daily: (date = '') => apiRequest(`/reports/daily${date ? `?date=${date}` : ''}`),
  products: () => apiRequest('/reports/products'),
  inventory: () => apiRequest('/reports/inventory?limit=100')
};

export const settingsService = {
  get: () => apiRequest('/settings')
};
