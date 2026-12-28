import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
if (import.meta.env.PROD) {
  if (!configuredApiUrl) {
    throw new Error('VITE_API_URL is required for production builds. Set it to the deployed API origin ending in /api/v1.');
  }
  let parsedApiUrl;
  try { parsedApiUrl = new URL(configuredApiUrl); }
  catch { throw new Error('VITE_API_URL must be an absolute HTTPS URL in production.'); }
  if (parsedApiUrl.protocol !== 'https:' || /^(localhost|127\.0\.0\.1)$/i.test(parsedApiUrl.hostname) || !parsedApiUrl.pathname.replace(/\/$/, '').endsWith('/api/v1')) {
    throw new Error('VITE_API_URL must be the HTTPS production API URL ending in /api/v1 (not localhost).');
  }
}

export const api = axios.create({
  baseURL: configuredApiUrl || '/api/v1',
  withCredentials: true,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

export const errorText = (e) => e.response?.data?.message || e.response?.data?.error?.message || 'Could not reach the server';
