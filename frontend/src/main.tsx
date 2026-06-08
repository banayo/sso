import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
import App from './App.tsx';
import { getToken } from './utils/auth';

// Intercept window.fetch globally to automatically attach Authorization header
const originalFetch = window.fetch;
window.fetch = async (input, init) => {
  const token = getToken();
  let updatedInit = init || {};

  if (token) {
    const headers = new Headers(updatedInit.headers || {});
    if (!headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    updatedInit = {
      ...updatedInit,
      headers,
    };
  }

  return originalFetch(input, updatedInit);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
