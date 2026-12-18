import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, LockKeyhole, Mail } from 'lucide-react';
import { apiErrorMessage } from './services/tasks.js';

export default function LoginPage({ onAuthenticate }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const registering = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onAuthenticate(mode, { name, email, password });
    } catch (reason) {
      setError(apiErrorMessage(reason, 'We could not sign you in. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-story">
      <div className="brand auth-brand"><span className="brand-mark"><Check size={19}/></span><span>taskflow<span className="brand-dot">.</span></span></div>
      <div className="auth-story-copy"><span className="auth-kicker">YOUR STUDY SPACE</span><h1>Make room for<br/>your next big thing.</h1><p>One calm place for assignments, exams, and the small steps that move them forward.</p><div className="auth-feature"><span><BookOpen size={17}/></span><div><strong>Plan one step at a time</strong><small>Set a start-by checkpoint before each deadline.</small></div></div></div>
      <span className="auth-copyright">TASKFLOW · STUDENT WORKSPACE</span>
    </section>
    <section className="auth-panel-wrap">
      <div className="auth-panel">
        <span className="auth-kicker">{registering ? 'GET STARTED' : 'WELCOME BACK'}</span>
        <h2>{registering ? 'Create your account' : 'Sign in to TaskFlow'}</h2>
        <p className="auth-subtitle">{registering ? 'Set up your private study workspace.' : 'Pick up where you left off.'}</p>
        <form onSubmit={submit} className="auth-form">
          {registering && <label>Your name<div className="auth-input"><input required minLength="2" maxLength="60" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Haritha Nasappa"/></div></label>}
          <label>Email address<div className="auth-input"><Mail size={16}/><input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com"/></div></label>
          <label>Password<div className="auth-input"><LockKeyhole size={16}/><input type="password" required minLength="8" maxLength="72" autoComplete={registering ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={registering ? 'At least 8 characters' : 'Enter your password'}/></div></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <button className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}<ArrowRight size={16}/></button>
        </form>
        <div className="auth-switch">{registering ? 'Already have an account?' : 'New to TaskFlow?'} <button type="button" onClick={() => { setMode(registering ? 'login' : 'register'); setError(''); }}>{registering ? 'Sign in' : 'Create an account'}</button></div>
      </div>
      <p className="auth-private">Your tasks are private to your account.</p>
    </section>
  </main>;
}
