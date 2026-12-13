import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { parseError } from '../api/client.js';

// Shared layout for Login and Register.
export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (f) => (e) => setValues((v) => ({ ...v, [f]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (isRegister && values.name.trim().length < 2) found.name = 'Enter your name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) found.email = 'Enter a valid email address.';
    if (values.password.length < (isRegister ? 6 : 1)) found.password = isRegister ? 'Use at least 6 characters.' : 'Enter your password.';
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate('/', { replace: true });
    } catch (err) {
      const { message, fieldErrors } = parseError(err);
      setErrors(fieldErrors);
      setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  const input = (name, label, type = 'text', extra = {}) => (
    <div className={`field ${errors[name] ? 'has-error' : ''}`}>
      <label htmlFor={`a-${name}`}>{label}</label>
      <input id={`a-${name}`} type={type} value={values[name]} onChange={set(name)} aria-invalid={Boolean(errors[name])} {...extra} />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <main className="auth">
      <div className="auth-card">
        <h1 className="brand-lg">Pipeline</h1>
        <p className="lead">{isRegister ? 'Create an account to track every application in one place.' : 'Log in to see where each application stands.'}</p>
        <form onSubmit={submit} noValidate>
          {isRegister && input('name', 'Name', 'text', { autoComplete: 'name' })}
          {input('email', 'Email', 'email', { autoComplete: 'email' })}
          {input('password', 'Password', 'password', { autoComplete: isRegister ? 'new-password' : 'current-password' })}
          {formError && <p className="banner error" role="alert">{formError}</p>}
          <button className="btn primary block" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>
        <p className="switch">
          {isRegister ? <>Already have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </div>
    </main>
  );
}
