import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ICONS = {
  home:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  rdv:     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  users:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
  services:<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93l-1.41 1.41"/><path d="M4.93 4.93l1.41 1.41"/></svg>,
  stats:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  logout:  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  notif:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
  new:     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  clock:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
};

const NAV = {
  ADMIN: [
    { label: 'Vue globale',      path: '/admin',                icon: 'home'     },
    { label: 'Rendez-vous',      path: '/admin/rendezvous',     icon: 'rdv'      },
    { label: 'Utilisateurs',     path: '/admin/utilisateurs',   icon: 'users'    },
    { label: 'Services',         path: '/admin/services',       icon: 'services' },
    { label: 'Employés',         path: '/admin/stats',          icon: 'stats'    },
    { label: 'Horaires',         path: '/admin/horaires',       icon: 'clock'    },
  ],
  EMPLOYE: [
    { label: 'Mon Planning',      path: '/employe',                    icon: 'rdv'   },
    { label: 'Mes Disponibilités',path: '/employe/disponibilites',     icon: 'clock' },
    { label: 'Notifications',     path: '/employe/notifications',      icon: 'notif' },
  ],
  CLIENT: [
    { label: 'Mes Rendez-vous',  path: '/client',               icon: 'rdv'      },
    { label: 'Nouveau RDV',      path: '/client/nouveau-rdv',   icon: 'new'      },
  ],
};

const Sidebar = () => {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, logout } = useAuth();

  const items = NAV[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside style={s.sidebar}>
      <div style={s.logo} onClick={() => navigate('/')}>
        <span style={s.logoIcon}>📅</span>
        <span style={s.logoText}>RDV Pro</span>
      </div>

      <div style={s.userBox}>
        <div style={s.avatar}>{user?.nom?.[0] || '?'}</div>
        <div>
          <div style={s.userName}>{user?.nom}</div>
          <div style={s.userRole}>{user?.role}</div>
        </div>
      </div>

      <nav style={s.nav}>
        {items.map(item => {
          const active = location.pathname === item.path ||
            (item.path !== '/admin' && item.path !== '/employe' && item.path !== '/client' &&
             location.pathname.startsWith(item.path));
          return (
            <button
              key={item.path}
              style={{ ...s.navItem, ...(active ? s.navItemActive : {}) }}
              onClick={() => navigate(item.path)}
            >
              <span style={{ ...s.navIcon, ...(active ? s.navIconActive : {}) }}>
                {ICONS[item.icon]}
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>

      <button style={s.logoutBtn} onClick={handleLogout}>
        <span>{ICONS.logout}</span>
        Se déconnecter
      </button>
    </aside>
  );
};

const s = {
  sidebar:       { width: 'var(--sidebar-w, 260px)', background: '#1e3a8a', display: 'flex', flexDirection: 'column', padding: '1.5rem 1rem', gap: 4, minHeight: '100vh', flexShrink: 0 },
  logo:          { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24, cursor: 'pointer', padding: '0 8px' },
  logoIcon:      { fontSize: 24 },
  logoText:      { fontSize: 18, fontWeight: 800, color: 'white' },
  userBox:       { display: 'flex', alignItems: 'center', gap: 10, background: 'rgba(255,255,255,0.1)', borderRadius: 10, padding: '10px 12px', marginBottom: 20 },
  avatar:        { width: 36, height: 36, borderRadius: '50%', background: '#3b82f6', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 16, flexShrink: 0 },
  userName:      { color: 'white', fontWeight: 600, fontSize: 13 },
  userRole:      { color: '#93c5fd', fontSize: 11, marginTop: 2 },
  nav:           { display: 'flex', flexDirection: 'column', gap: 2, flex: 1 },
  navItem:       { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, border: 'none', background: 'transparent', color: '#93c5fd', cursor: 'pointer', fontSize: 14, fontWeight: 500, textAlign: 'left', transition: 'all 0.15s' },
  navItemActive: { background: 'rgba(255,255,255,0.15)', color: 'white', fontWeight: 600 },
  navIcon:       { color: '#93c5fd', flexShrink: 0 },
  navIconActive: { color: 'white' },
  logoutBtn:     { display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: '#93c5fd', cursor: 'pointer', fontSize: 14, marginTop: 8 },
};

export default Sidebar;