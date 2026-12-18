import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import LoginPage from './LoginPage.jsx';
import { apiErrorMessage, authService } from './services/tasks.js';

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [serviceError, setServiceError] = useState('');

  useEffect(() => {
    let active = true;
    authService.me()
      .then(({ user: currentUser }) => { if (active) setUser(currentUser); })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) setUser(null);
        else setServiceError(apiErrorMessage(error, 'TaskFlow could not reach its API. Check your connection and retry.'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function authenticate(mode, details) {
    const result = mode === 'register'
      ? await authService.register(details)
      : await authService.login(details);
    setUser(result.user);
  }

  async function logout() {
    try { await authService.logout(); } finally { setUser(null); }
  }

  function retry() {
    setServiceError(''); setLoading(true);
    authService.me()
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error) => {
        if (error.response?.status === 401) setUser(null);
        else setServiceError(apiErrorMessage(error, 'TaskFlow could not reach its API. Check your connection and retry.'));
      })
      .finally(() => setLoading(false));
  }

  if (loading) return <div className="auth-loading" role="status">Opening your workspace…</div>;
  if (serviceError) return <main className="auth-loading auth-service-error"><section role="alert"><h1>TaskFlow is unavailable</h1><p>{serviceError}</p><button className="btn primary" onClick={retry}>Try again</button></section></main>;
  if (!user) return <LoginPage onAuthenticate={authenticate} />;
  return <App user={user} onLogout={logout} />;
}
