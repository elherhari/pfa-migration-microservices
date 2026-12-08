import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterPage = () => {
  const navigate     = useNavigate();
  const { register } = useAuth();
  const nomRef       = useRef();
  const emailRef     = useRef();
  const passwordRef  = useRef();
  const phoneRef     = useRef();
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);
  const [showPw,  setShowPw]  = useState(false);

  const validate = () => {
    const errs = {};
    if (!nomRef.current?.value.trim())   errs.nom   = 'Nom requis';
    if (!emailRef.current?.value.trim()) errs.email = 'Email requis';
    if (!passwordRef.current?.value)     errs.pw    = 'Mot de passe requis';
    else if (passwordRef.current.value.length < 6) errs.pw = 'Minimum 6 caractères';
    if (!phoneRef.current?.value.trim()) errs.tel   = 'Téléphone requis';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true); setErrors({});
    try {
      await register(
        nomRef.current.value.trim(),
        emailRef.current.value.trim(),
        passwordRef.current.value,
        phoneRef.current.value.trim()
      );
      navigate('/client');
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setErrors({ global: 'Serveur inaccessible.' });
      } else {
        setErrors({ global: err.response?.data?.error || 'Erreur lors de l\'inscription.' });
      }
    } finally { setLoading(false); }
  };

  return (
    <div style={s.page}>
      <div style={s.bg} />
      <div style={s.card}>
        <div style={s.logoRow} onClick={() => navigate('/')}>
          <span style={s.logoIcon}>📅</span>
          <span style={s.logoText}>RDV Pro</span>
        </div>
        <h2 style={s.title}>Créer un compte</h2>
        <p style={s.sub}>Accès réservé aux clients</p>

        <div style={s.infoBanner}>
          <span>ℹ️</span>
          <span>Les comptes employés et admins sont créés par l'administrateur</span>
        </div>

        {errors.global && <div style={s.errorBox}>⚠ {errors.global}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div style={s.row}>
            <div style={{...s.group, flex:1}}>
              <label style={s.label}>Nom complet</label>
              <input ref={nomRef} style={{...s.input, borderColor: errors.nom?'#fca5a5':'#e2e8f0'}}
                type="text" placeholder="Votre nom" />
              {errors.nom && <span style={s.err}>{errors.nom}</span>}
            </div>
          </div>

          <div style={s.group}>
            <label style={s.label}>Email</label>
            <input ref={emailRef} style={{...s.input, borderColor: errors.email?'#fca5a5':'#e2e8f0'}}
              type="email" placeholder="vous@exemple.com" />
            {errors.email && <span style={s.err}>{errors.email}</span>}
          </div>

          <div style={s.row2}>
            <div style={{...s.group, flex:1}}>
              <label style={s.label}>Mot de passe</label>
              <div style={s.inputWrap}>
                <input ref={passwordRef}
                  style={{...s.input, paddingRight:44, borderColor: errors.pw?'#fca5a5':'#e2e8f0'}}
                  type={showPw?'text':'password'} placeholder="Min. 6 caractères" />
                <button type="button" style={s.eyeBtn} onClick={() => setShowPw(v=>!v)}>
                  {showPw?'🙈':'👁'}
                </button>
              </div>
              {errors.pw && <span style={s.err}>{errors.pw}</span>}
            </div>
            <div style={{...s.group, flex:1}}>
              <label style={s.label}>Téléphone</label>
              <input ref={phoneRef} style={{...s.input, borderColor: errors.tel?'#fca5a5':'#e2e8f0'}}
                type="tel" placeholder="0612345678" />
              {errors.tel && <span style={s.err}>{errors.tel}</span>}
            </div>
          </div>

          <button type="submit" style={s.btn} disabled={loading}>
            {loading ? 'Création...' : 'Créer mon compte →'}
          </button>
        </form>

        <div style={s.switchBox}>
          <span style={s.switchText}>Déjà un compte ?</span>
          <Link to="/login" style={s.switchLink}>Se connecter</Link>
        </div>
        <div style={s.backRow}>
          <span onClick={() => navigate('/')} style={s.backBtn}>← Retour à l'accueil</span>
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
    width: '100%', maxWidth: 520,
    boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
    position: 'relative', zIndex: 1,
  },
  logoRow: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, cursor: 'pointer', justifyContent: 'center' },
  logoIcon: { fontSize: 28 },
  logoText: { fontSize: 20, fontWeight: 800, color: '#0f172a' },
  title: { fontSize: 26, fontWeight: 800, color: '#0f172a', marginBottom: 6, textAlign: 'center' },
  sub: { fontSize: 14, color: '#64748b', marginBottom: 16, textAlign: 'center' },
  infoBanner: {
    display: 'flex', gap: 8, alignItems: 'center',
    background: '#eff6ff', border: '1px solid #bfdbfe',
    color: '#1d4ed8', padding: '10px 14px', borderRadius: 10,
    fontSize: 12, marginBottom: 20,
  },
  errorBox: { background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 16 },
  row: { display: 'flex', gap: 16 },
  row2: { display: 'flex', gap: 16 },
  group: { marginBottom: 16 },
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 },
  input: { width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, color: '#0f172a', background: '#f8fafc', boxSizing: 'border-box', outline: 'none' },
  inputWrap: { position: 'relative' },
  eyeBtn: { position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 },
  err: { fontSize: 12, color: '#dc2626', marginTop: 4, display: 'block' },
  btn: { width: '100%', padding: '13px', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: 'white', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 8, boxShadow: '0 4px 14px rgba(37,99,235,0.4)' },
  switchBox: { textAlign: 'center', marginTop: 20 },
  switchText: { fontSize: 13, color: '#64748b', display: 'block', marginBottom: 6 },
  switchLink: { fontSize: 14, color: '#2563eb', fontWeight: 700, textDecoration: 'none', display: 'inline-block', padding: '8px 20px', border: '1.5px solid #2563eb', borderRadius: 8 },
  backRow: { textAlign: 'center', marginTop: 12 },
  backBtn: { fontSize: 12, color: '#94a3b8', cursor: 'pointer' },
};

export default RegisterPage;