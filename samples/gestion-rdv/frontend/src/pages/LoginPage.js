import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const navigate    = useNavigate();
  const { login }   = useAuth();
  const emailRef    = useRef();
  const passwordRef = useRef();
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw,  setShowPw]  = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const email = emailRef.current?.value.trim() || '';
    const pw    = passwordRef.current?.value     || '';
    if (!email || !pw) { setError('Remplissez tous les champs.'); return; }
    setLoading(true);
    setError('');
    try {
      const role = await login(email, pw);
      if (role === 'ADMIN')        navigate('/admin');
      else if (role === 'EMPLOYE') navigate('/employe');
      else                         navigate('/client');
    } catch (err) {
      setError(err.response?.data?.error || 'Email ou mot de passe incorrect.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.bg} />
      <div style={s.card}>
        <div style={s.logoRow} onClick={() => navigate('/')}>
          <span style={s.logoIcon}>📅</span>
          <span style={s.logoText}>RDV Pro</span>
        </div>
        <h2 style={s.title}>Bon retour 👋</h2>
        <p style={s.sub}>Connectez-vous à votre espace personnel</p>

        {error && <div style={s.errorBox}>⚠ {error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div style={s.group}>
            <label style={s.label}>Adresse email</label>
            <input ref={emailRef} style={s.input} type="email"
              placeholder="vous@exemple.com" onChange={() => setError('')} />
          </div>
          <div style={s.group}>
            <label style={s.label}>Mot de passe</label>
            <div style={s.inputWrap}>
              <input ref={passwordRef}
                style={{...s.input, paddingRight: 44}}
                type={showPw ? 'text' : 'password'}
                placeholder="••••••••" onChange={() => setError('')} />
              <button type="button" style={s.eyeBtn}
                onClick={() => setShowPw(v => !v)}>
                {showPw ? '🙈' : '👁'}
              </button>
            </div>
          </div>
          <button type="submit" style={s.btn} disabled={loading}>
            {loading ? 'Connexion en cours...' : 'Se connecter →'}
          </button>
        </form>

        <div style={s.divider}><span>ou</span></div>

        <div style={s.switchBox}>
          <span style={s.switchText}>Pas encore de compte ?</span>
          <Link to="/register" style={s.switchLink}>Créer un compte client</Link>
        </div>

        <div style={s.backRow}>
          <span onClick={() => navigate('/')} style={s.backBtn}>
            ← Retour à l'accueil
          </span>
        </div>
      </div>
    </div>
  );
};

const s = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 40%, #3b82f6 70%, #06b6d4 100%)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: "'Plus Jakarta Sans', sans-serif", padding: '2rem',
    position: 'relative', overflow: 'hidden',
  },
  bg: {
    position: 'absolute', inset: 0,
    background: 'radial-gradient(ellipse at 20% 50%, rgba(120,119,198,0.3) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(59,130,246,0.4) 0%, transparent 50%)',
    pointerEvents: 'none',
  },
  card: {
    background: 'rgba(255,255,255,0.97)',
    borderRadius: 24, padding: '2.5rem 3rem',
    width: '100%', maxWidth: 440,
    boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
    position: 'relative', zIndex: 1,
  },
  logoRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    marginBottom: 28, cursor: 'pointer',
    justifyContent: 'center',
  },
  logoIcon: { fontSize: 28 },
  logoText: { fontSize: 20, fontWeight: 800, color: '#0f172a' },
  title: { fontSize: 26, fontWeight: 800, color: '#0f172a', marginBottom: 6, textAlign: 'center' },
  sub: { fontSize: 14, color: '#64748b', marginBottom: 28, textAlign: 'center' },
  errorBox: {
    background: '#fef2f2', border: '1px solid #fecaca',
    color: '#dc2626', padding: '10px 14px', borderRadius: 10,
    fontSize: 13, marginBottom: 16,
  },
  group: { marginBottom: 18 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 },
  input: {
    width: '100%', padding: '12px 14px',
    border: '1.5px solid #e2e8f0', borderRadius: 10,
    fontSize: 14, color: '#0f172a', background: '#f8fafc',
    boxSizing: 'border-box', outline: 'none',
    transition: 'border-color 0.2s',
  },
  inputWrap: { position: 'relative' },
  eyeBtn: {
    position: 'absolute', right: 12, top: '50%',
    transform: 'translateY(-50%)',
    background: 'none', border: 'none', cursor: 'pointer', fontSize: 16,
  },
  btn: {
    width: '100%', padding: '13px',
    background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
    color: 'white', border: 'none', borderRadius: 10,
    fontSize: 15, fontWeight: 700, cursor: 'pointer',
    marginTop: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.4)',
    letterSpacing: 0.3,
  },
  divider: {
    textAlign: 'center', margin: '20px 0',
    borderTop: '1px solid #e2e8f0', lineHeight: 0,
  },
  switchBox: { textAlign: 'center', marginTop: 20 },
  switchText: { fontSize: 13, color: '#64748b', display: 'block', marginBottom: 6 },
  switchLink: {
    fontSize: 14, color: '#2563eb', fontWeight: 700,
    textDecoration: 'none', display: 'inline-block',
    padding: '8px 20px', border: '1.5px solid #2563eb',
    borderRadius: 8,
  },
  backRow: { textAlign: 'center', marginTop: 16 },
  backBtn: { fontSize: 12, color: '#94a3b8', cursor: 'pointer' },
};

export default LoginPage;