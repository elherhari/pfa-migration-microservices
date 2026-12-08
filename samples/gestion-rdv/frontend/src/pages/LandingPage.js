import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ rdv: 0, clients: 0, employes: 0, services: 0 });

  useEffect(() => {
    const targets = { rdv: 1250, clients: 340, employes: 12, services: 5 };
    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setStats({
        rdv: Math.floor(targets.rdv * progress),
        clients: Math.floor(targets.clients * progress),
        employes: Math.floor(targets.employes * progress),
        services: Math.floor(targets.services * progress),
      });
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={styles.page}>
      {/* NAVBAR */}
      <nav style={styles.nav}>
        <div style={styles.navLogo}>
          <span style={styles.navLogoIcon}>📅</span>
          <span style={styles.navLogoText}>RDV Pro</span>
        </div>
        <div style={styles.navLinks}>
          <button style={styles.navBtn} onClick={() => navigate('/login')}>Se connecter</button>
          <button style={styles.navBtnPrimary} onClick={() => navigate('/register')}>Commencer gratuitement</button>
        </div>
      </nav>

      {/* HERO */}
      <section style={styles.hero}>
        <div style={styles.heroBadge}>🚀 Plateforme intelligente de gestion RDV</div>
        <h1 style={styles.heroTitle}>
          Gérez vos rendez-vous<br />
          <span style={styles.heroTitleAccent}>facilement & intelligemment</span>
        </h1>
        <p style={styles.heroSubtitle}>
          Une solution complète pour les petites et moyennes entreprises.<br />
          Réservation en ligne, notifications automatiques, tableau de bord complet.
        </p>
        <div style={styles.heroBtns}>
          <button style={styles.btnPrimary} onClick={() => navigate('/register')}>
            Créer un compte gratuit →
          </button>
          <button style={styles.btnSecondary} onClick={() => navigate('/login')}>
            Se connecter
          </button>
        </div>
      </section>

      {/* STATS */}
      <section style={styles.statsSection}>
        {[
          { label: 'Rendez-vous gérés', value: stats.rdv + '+', color: '#2563eb' },
          { label: 'Clients satisfaits', value: stats.clients + '+', color: '#16a34a' },
          { label: 'Employés actifs', value: stats.employes + '+', color: '#d97706' },
          { label: 'Services disponibles', value: stats.services + '+', color: '#7c3aed' },
        ].map((s, i) => (
          <div key={i} style={styles.statCard}>
            <div style={{ ...styles.statValue, color: s.color }}>{s.value}</div>
            <div style={styles.statLabel}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* FEATURES */}
      <section style={styles.featuresSection}>
        <h2 style={styles.sectionTitle}>Tout ce dont vous avez besoin</h2>
        <p style={styles.sectionSubtitle}>Une plateforme complète pour gérer votre activité</p>
        <div style={styles.featuresGrid}>
          {[
            { icon: '📱', title: 'Réservation en ligne', desc: "Vos clients réservent 24h/24 depuis n'importe quel appareil." },
            { icon: '🤖', title: 'Affectation automatique', desc: "L'algorithme intelligent assigne automatiquement le meilleur créneau." },
            { icon: '🔔', title: 'Notifications automatiques', desc: 'Client et employé reçoivent une confirmation instantanée.' },
            { icon: '📊', title: 'Tableau de bord admin', desc: 'Statistiques complètes et gestion centralisée de votre activité.' },
            { icon: '👥', title: 'Gestion multi-employés', desc: 'Gérez plusieurs employés avec leurs disponibilités.' },
            { icon: '🔒', title: 'Sécurité JWT', desc: 'Authentification sécurisée avec tokens JWT pour chaque rôle.' },
          ].map((f, i) => (
            <div key={i} style={styles.featureCard}>
              <div style={styles.featureIcon}>{f.icon}</div>
              <h3 style={styles.featureTitle}>{f.title}</h3>
              <p style={styles.featureDesc}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={styles.ctaSection}>
        <h2 style={styles.ctaTitle}>Prêt à commencer ?</h2>
        <p style={styles.ctaSubtitle}>Rejoignez notre plateforme et simplifiez la gestion de vos rendez-vous</p>
        <button style={styles.ctaBtn} onClick={() => navigate('/register')}>
          Créer mon compte gratuitement →
        </button>
      </section>

      {/* FOOTER */}
      <footer style={styles.footer}>
        <div style={styles.footerLogo}>📅 RDV Pro</div>
        <p style={styles.footerText}>© 2026 RDV Pro — Plateforme intelligente de gestion des rendez-vous pour PME</p>
        <div style={styles.footerLinks}>
          <span onClick={() => navigate('/login')} style={styles.footerLink}>Connexion</span>
          <span onClick={() => navigate('/register')} style={styles.footerLink}>Inscription</span>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  page: { fontFamily: "'Plus Jakarta Sans', sans-serif", background: '#f8fafc', minHeight: '100vh' },
  nav: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 4rem', background: '#fff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' },
  navLogo: { display: 'flex', alignItems: 'center', gap: 8 },
  navLogoIcon: { fontSize: 24 },
  navLogoText: { fontSize: 20, fontWeight: 700, color: '#0f172a' },
  navLinks: { display: 'flex', gap: 12, alignItems: 'center' },
  navBtn: { padding: '8px 20px', border: '1px solid #e2e8f0', borderRadius: 8, background: 'white', cursor: 'pointer', fontSize: 14, fontWeight: 500, color: '#334155' },
  navBtnPrimary: { padding: '8px 20px', border: 'none', borderRadius: 8, background: '#2563eb', color: 'white', cursor: 'pointer', fontSize: 14, fontWeight: 600 },
  hero: { textAlign: 'center', padding: '6rem 2rem 5rem', background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 50%, #f0fdf4 100%)' },
  heroBadge: { display: 'inline-block', background: '#eff6ff', color: '#2563eb', padding: '6px 16px', borderRadius: 99, fontSize: 13, fontWeight: 600, marginBottom: 24, border: '1px solid #bfdbfe' },
  heroTitle: { fontSize: 56, fontWeight: 800, color: '#0f172a', marginBottom: 20, lineHeight: 1.15 },
  heroTitleAccent: { color: '#2563eb' },
  heroSubtitle: { fontSize: 18, color: '#64748b', lineHeight: 1.7, maxWidth: 600, margin: '0 auto 40px' },
  heroBtns: { display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' },
  btnPrimary: { padding: '14px 32px', background: '#2563eb', color: 'white', border: 'none', borderRadius: 10, fontSize: 16, fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.3)' },
  btnSecondary: { padding: '14px 32px', background: 'white', color: '#334155', border: '1px solid #e2e8f0', borderRadius: 10, fontSize: 16, fontWeight: 500, cursor: 'pointer' },
  statsSection: { display: 'flex', justifyContent: 'center', gap: 24, padding: '3rem 4rem', flexWrap: 'wrap', background: 'white', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' },
  statCard: { textAlign: 'center', padding: '1.5rem 3rem' },
  statValue: { fontSize: 42, fontWeight: 800, lineHeight: 1 },
  statLabel: { fontSize: 14, color: '#64748b', marginTop: 6, fontWeight: 500 },
  featuresSection: { padding: '5rem 4rem', textAlign: 'center' },
  sectionTitle: { fontSize: 36, fontWeight: 800, color: '#0f172a', marginBottom: 12 },
  sectionSubtitle: { fontSize: 16, color: '#64748b', marginBottom: 48 },
  featuresGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24, maxWidth: 1100, margin: '0 auto' },
  featureCard: { background: 'white', borderRadius: 16, padding: '2rem', textAlign: 'left', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' },
  featureIcon: { fontSize: 36, marginBottom: 16 },
  featureTitle: { fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 },
  featureDesc: { fontSize: 14, color: '#64748b', lineHeight: 1.6 },
  ctaSection: { padding: '5rem 2rem', textAlign: 'center', background: 'linear-gradient(135deg, #2563eb, #1d4ed8)' },
  ctaTitle: { fontSize: 40, fontWeight: 800, color: 'white', marginBottom: 16 },
  ctaSubtitle: { fontSize: 18, color: '#bfdbfe', marginBottom: 36 },
  ctaBtn: { padding: '16px 40px', background: 'white', color: '#2563eb', border: 'none', borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' },
  footer: { padding: '2rem 4rem', background: '#0f172a', textAlign: 'center' },
  footerLogo: { fontSize: 20, fontWeight: 700, color: 'white', marginBottom: 8 },
  footerText: { fontSize: 13, color: '#64748b', marginBottom: 12 },
  footerLinks: { display: 'flex', gap: 24, justifyContent: 'center' },
  footerLink: { fontSize: 13, color: '#94a3b8', cursor: 'pointer' },
};