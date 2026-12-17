import React, { useEffect, useState } from 'react';
import App from './App.jsx';
import LoginPage from './LoginPage.jsx';
import { authService } from './services/tasks.js';

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    authService.me()
      .then(({ user: currentUser }) => { if (active) setUser(currentUser); })
      .catch(() => { if (active) setUser(null); })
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

  if (loading) return <div className="auth-loading" role="status">Opening your workspace…</div>;
  if (!user) return <LoginPage onAuthenticate={authenticate} />;
  return <App user={user} onLogout={logout} />;
}
