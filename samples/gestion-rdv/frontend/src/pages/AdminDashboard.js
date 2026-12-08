import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ToastContainer, useToast } from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import { getAllRdv, confirmerRdv, annulerRdv, deleteRdv } from '../api/rendezvousApi';
import {
  getAdminStats, getAllUtilisateurs, deleteUtilisateur,
  getAllServices, createService, updateService, deleteService,
  getAllEmployes, createEmploye, deleteEmploye, createAdmin,
} from '../api/servicesApi';
import api from '../api/axiosConfig';

const SL = { EN_ATTENTE: 'En attente', CONFIRME: 'Confirmé', ANNULE: 'Annulé', TERMINE: 'Terminé' };
const SC = { EN_ATTENTE: 'badge-pending', CONFIRME: 'badge-confirmed', ANNULE: 'badge-cancelled', TERMINE: 'badge-completed' };
const RS = {
  ADMIN:   { background: '#fef3c7', color: '#92400e' },
  EMPLOYE: { background: '#eff6ff', color: '#1d4ed8' },
  CLIENT:  { background: '#f0fdf4', color: '#166534' },
};
const TABS = ['Vue globale', 'Rendez-vous', 'Utilisateurs', 'Services', 'Employés', 'Horaires'];
const TAB_PATHS = ['/admin', '/admin/rendezvous', '/admin/utilisateurs', '/admin/services', '/admin/stats', '/admin/horaires'];

const getTabFromPath = (path) => {
  if (path.includes('/rendezvous'))   return 1;
  if (path.includes('/utilisateurs')) return 2;
  if (path.includes('/services'))     return 3;
  if (path.includes('/stats') || path.includes('/employes')) return 4;
  if (path.includes('/horaires'))     return 5;
  return 0;
};

const AdminDashboard = () => {
  const { toasts, toast } = useToast();
  const { user }          = useAuth();
  const location          = useLocation();
  const navigate          = useNavigate();

  const [tab,      setTab]      = useState(() => getTabFromPath(location.pathname));
  const [stats,    setStats]    = useState(null);
  const [rdvList,  setRdvList]  = useState([]);
  const [users,    setUsers]    = useState([]);
  const [services, setServices] = useState([]);
  const [employes, setEmployes] = useState([]);
  const [horaires, setHoraires] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);

  // Modals Service
  const [svcModal, setSvcModal] = useState(false);
  const [editSvc,  setEditSvc]  = useState(null);
  const svcNomRef = useRef(); const svcDescRef  = useRef();
  const svcDureeRef = useRef(); const svcTarifRef = useRef();

  // Modal Employé
  const [empModal, setEmpModal] = useState(false);
  const empNomRef = useRef(); const empEmailRef = useRef();
  const empPwRef  = useRef(); const empSpecRef  = useRef();

  // Modal Admin
  const [adminModal, setAdminModal] = useState(false);
  const adminNomRef = useRef(); const adminEmailRef = useRef(); const adminPwRef = useRef();

  // Modal Modifier RDV
  const [rdvModal,  setRdvModal]  = useState(false);
  const [editRdv,   setEditRdv]   = useState(null);
  const rdvDateRef  = useRef(); const rdvDebutRef = useRef(); const rdvFinRef = useRef();

  // Modal Horaire
  const [horaireModal, setHoraireModal] = useState(false);
  const [horaireEmployeId, setHoraireEmployeId] = useState('');
  const horJourRef  = useRef(); const horDebutRef = useRef();
  const horFinRef   = useRef(); const horTypeRef  = useRef();

  useEffect(() => { setTab(getTabFromPath(location.pathname)); }, [location.pathname]);

  const loadHoraires = useCallback(async () => {
    try {
      const res = await api.get('/disponibilites');
      setHoraires(res.data);
    } catch {}
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [stRes, rdvRes, usrRes, svcRes, empRes] = await Promise.all([
        getAdminStats(), getAllRdv(), getAllUtilisateurs(), getAllServices(), getAllEmployes(),
      ]);
      setStats(stRes.data);
      setRdvList(rdvRes.data);
      setUsers(usrRes.data);
      setServices(svcRes.data);
      setEmployes(empRes.data);
      await loadHoraires();
    } catch { toast.error('Erreur lors du chargement.'); }
    finally  { setLoading(false); }
  }, [loadHoraires]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── RDV actions ──
  const handleConfirm = async (id) => {
    try {
      await confirmerRdv(id);
      setRdvList(p => p.map(r => r.id === id ? { ...r, statut: 'CONFIRME' } : r));
      toast.success('RDV confirmé.');
    } catch { toast.error('Erreur confirmation.'); }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Annuler ce RDV ?')) return;
    try {
      await annulerRdv(id);
      setRdvList(p => p.map(r => r.id === id ? { ...r, statut: 'ANNULE' } : r));
      toast.success('RDV annulé.');
    } catch { toast.error('Erreur annulation.'); }
  };

  const handleDeleteRdv = async (id) => {
    if (!window.confirm('Supprimer définitivement ce RDV ?')) return;
    try {
      await deleteRdv(id);
      setRdvList(p => p.filter(r => r.id !== id));
      toast.success('RDV supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  // ── Modifier RDV ──
  const openEditRdv = (rdv) => {
    setEditRdv(rdv);
    setRdvModal(true);
    setTimeout(() => {
      if (rdvDateRef.current)  rdvDateRef.current.value  = rdv.localDate   || '';
      if (rdvDebutRef.current) rdvDebutRef.current.value = rdv.heureDebut  ? rdv.heureDebut.substring(0,5) : '';
      if (rdvFinRef.current)   rdvFinRef.current.value   = rdv.heureFin    ? rdv.heureFin.substring(0,5)   : '';
    }, 0);
  };

  const handleRdvSave = async (e) => {
    e.preventDefault();
    const localDate  = rdvDateRef.current?.value  || '';
    const heureDebut = rdvDebutRef.current?.value || '';
    const heureFin   = rdvFinRef.current?.value   || '';
    if (!localDate || !heureDebut || !heureFin) { toast.error('Remplissez tous les champs.'); return; }
    setSaving(true);
    try {
      await api.put(`/rendezvous/${editRdv.id}`, {
        clientId:  editRdv.clientId,
        employeId: editRdv.employeId,
        serviceId: editRdv.serviceId,
        localDate, heureDebut, heureFin,
      });
      setRdvList(p => p.map(r => r.id === editRdv.id ? { ...r, localDate, heureDebut, heureFin } : r));
      toast.success('RDV modifié.');
      setRdvModal(false);
    } catch { toast.error('Erreur modification RDV.'); }
    finally { setSaving(false); }
  };

  // ── Utilisateurs ──
  const handleDeleteUser = async (id) => {
    if (!window.confirm('Supprimer cet utilisateur ?')) return;
    try {
      await deleteUtilisateur(id);
      setUsers(p => p.filter(u => u.id !== id));
      toast.success('Utilisateur supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  // ── Services ──
  useEffect(() => {
    if (svcModal) {
      setTimeout(() => {
        if (svcNomRef.current)   svcNomRef.current.value   = editSvc?.nom         || '';
        if (svcDescRef.current)  svcDescRef.current.value  = editSvc?.description || '';
        if (svcDureeRef.current) svcDureeRef.current.value = editSvc?.duree       || '';
        if (svcTarifRef.current) svcTarifRef.current.value = editSvc?.tarif       || '';
      }, 0);
    }
  }, [svcModal, editSvc]);

  const handleSvcSave = async (e) => {
    e.preventDefault();
    const nom   = svcNomRef.current?.value.trim()  || '';
    const desc  = svcDescRef.current?.value.trim() || '';
    const duree = Number(svcDureeRef.current?.value || 0);
    const tarif = Number(svcTarifRef.current?.value || 0);
    if (!nom || !duree || !tarif) { toast.error('Champs obligatoires manquants.'); return; }
    setSaving(true);
    try {
      if (editSvc) {
        const res = await updateService(editSvc.id, { nom, description: desc, duree, tarif });
        setServices(p => p.map(s => s.id === editSvc.id ? res.data : s));
        toast.success('Service modifié.');
      } else {
        const res = await createService({ nom, description: desc, duree, tarif });
        setServices(p => [...p, res.data]);
        toast.success('Service créé.');
      }
      setSvcModal(false);
    } catch { toast.error('Erreur sauvegarde.'); }
    finally { setSaving(false); }
  };

  const handleDeleteSvc = async (id) => {
    if (!window.confirm('Supprimer ce service ?')) return;
    try {
      await deleteService(id);
      setServices(p => p.filter(s => s.id !== id));
      toast.success('Service supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  // ── Employés ──
  const handleEmpSave = async (e) => {
    e.preventDefault();
    const nom   = empNomRef.current?.value.trim()   || '';
    const email = empEmailRef.current?.value.trim() || '';
    const pw    = empPwRef.current?.value           || '';
    const spec  = empSpecRef.current?.value.trim()  || '';
    if (!nom || !email || !pw) { toast.error('Nom, email et mot de passe requis.'); return; }
    setSaving(true);
    try {
      const res = await createEmploye({ nom, email, motDePasse: pw, specialite: spec });
      setEmployes(p => [...p, res.data]);
      toast.success('Employé créé.');
      setEmpModal(false);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur création employé.'); }
    finally { setSaving(false); }
  };

  const handleDeleteEmp = async (id) => {
    if (!window.confirm('Supprimer cet employé ?')) return;
    try {
      await deleteEmploye(id);
      setEmployes(p => p.filter(e => e.id !== id));
      toast.success('Employé supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  // ── Admin ──
  const handleAdminSave = async (e) => {
    e.preventDefault();
    const nom   = adminNomRef.current?.value.trim()   || '';
    const email = adminEmailRef.current?.value.trim() || '';
    const pw    = adminPwRef.current?.value           || '';
    if (!nom || !email || !pw) { toast.error('Tous les champs sont requis.'); return; }
    setSaving(true);
    try {
      const res = await createAdmin({ nom, email, motDePasse: pw });
      setUsers(p => [...p, { id: res.data.id, nom, email, role: 'ADMIN' }]);
      toast.success('Administrateur créé.');
      setAdminModal(false);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur création admin.'); }
    finally { setSaving(false); }
  };

  // ── Horaires ──
  const handleHoraireSave = async (e) => {
    e.preventDefault();
    const jour      = horJourRef.current?.value  || '';
    const heureDebut = horDebutRef.current?.value || '';
    const heureFin   = horFinRef.current?.value   || '';
    const type       = horTypeRef.current?.value  || 'DISPONIBLE';
    if (!horaireEmployeId || !jour || !heureDebut || !heureFin) {
      toast.error('Remplissez tous les champs.'); return;
    }
    setSaving(true);
    try {
      const res = await api.post('/disponibilites', {
        employeId: horaireEmployeId, jour, heureDebut, heureFin, type,
      });
      setHoraires(p => [...p, res.data]);
      toast.success('Créneau ajouté.');
      setHoraireModal(false);
    } catch { toast.error('Erreur ajout créneau.'); }
    finally { setSaving(false); }
  };

  const handleSignalerIndispo = async (id) => {
    if (!window.confirm('Marquer ce créneau comme indisponible (CONGE) ?')) return;
    try {
      await api.put(`/disponibilites/${id}`, { type: 'CONGE' });
      setHoraires(p => p.map(h => h.id === id ? { ...h, type: 'CONGE' } : h));
      toast.success('Indisponibilité signalée.');
    } catch { toast.error('Erreur.'); }
  };

  const handleRestoreDispo = async (id) => {
    try {
      await api.put(`/disponibilites/${id}`, { type: 'DISPONIBLE' });
      setHoraires(p => p.map(h => h.id === id ? { ...h, type: 'DISPONIBLE' } : h));
      toast.success('Créneau restauré.');
    } catch { toast.error('Erreur.'); }
  };

  const handleDeleteHoraire = async (id) => {
    if (!window.confirm('Supprimer ce créneau ?')) return;
    try {
      await api.delete(`/disponibilites/${id}`);
      setHoraires(p => p.filter(h => h.id !== id));
      toast.success('Créneau supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  const handleTabChange = (i) => { setTab(i); navigate(TAB_PATHS[i]); };

  const TypeBadge = ({ type }) => {
    const map = {
      DISPONIBLE: { bg: '#f0fdf4', color: '#16a34a', label: 'Disponible' },
      OCCUPE:     { bg: '#fffbeb', color: '#d97706', label: 'Occupé'     },
      CONGE:      { bg: '#fef2f2', color: '#dc2626', label: 'Congé'      },
    };
    const s = map[type] || map.DISPONIBLE;
    return <span className="badge" style={{ background: s.bg, color: s.color }}>{s.label}</span>;
  };

  const RdvActions = ({ rdv }) => (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      <button className="btn btn-secondary btn-sm" onClick={() => openEditRdv(rdv)}>✏️ Modifier</button>
      {rdv.statut === 'EN_ATTENTE' && (
        <button className="btn btn-success btn-sm" onClick={() => handleConfirm(rdv.id)}>✓ Confirmer</button>
      )}
      {rdv.statut !== 'ANNULE' && (
        <button className="btn btn-danger btn-sm" onClick={() => handleCancel(rdv.id)}>✕ Annuler</button>
      )}
      <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteRdv(rdv.id)}>🗑</button>
    </div>
  );

  if (loading) return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" style={{ width: 44, height: 44 }} />
      </main>
    </div>
  );

  const liveStats = {
    total:     rdvList.length,
    confirmed: rdvList.filter(r => r.statut === 'CONFIRME').length,
    pending:   rdvList.filter(r => r.statut === 'EN_ATTENTE').length,
    cancelled: rdvList.filter(r => r.statut === 'ANNULE').length,
  };

  return (
    <div className="app-layout">
      <Sidebar />
      <ToastContainer toasts={toasts} />
      <main className="main-content page-enter">
        <div className="page-header">
          <div>
            <h1>Administration</h1>
            <p>Gérez votre plateforme — Bonjour, <strong>{user?.nom}</strong></p>
          </div>
        </div>

        <div className="tabs">
          {TABS.map((t, i) => (
            <button key={t} className={`tab-btn${tab === i ? ' active' : ''}`} onClick={() => handleTabChange(i)}>
              {t}
            </button>
          ))}
        </div>

        {/* ── Tab 0 : Vue globale ── */}
        {tab === 0 && (
          <div className="page-enter">
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))' }}>
              {[
                { label: 'Total RDV',     value: stats?.totalRdv           ?? liveStats.total,     color: '#6d28d9', bg: '#f5f3ff' },
                { label: 'Confirmés',     value: stats?.rdvConfirmes       ?? liveStats.confirmed, color: '#16a34a', bg: '#f0fdf4' },
                { label: 'En attente',    value: stats?.rdvEnAttente       ?? liveStats.pending,   color: '#d97706', bg: '#fffbeb' },
                { label: 'Annulés',       value: stats?.rdvAnnules         ?? liveStats.cancelled, color: '#dc2626', bg: '#fef2f2' },
                { label: 'Clients',       value: stats?.totalClients       ?? '—',                 color: '#0284c7', bg: '#f0f9ff' },
                { label: 'Employés',      value: stats?.totalEmployes      ?? employes.length,     color: '#7c3aed', bg: '#faf5ff' },
                { label: 'Services',      value: stats?.totalServices      ?? services.length,     color: '#0891b2', bg: '#ecfeff' },
                { label: 'Notifications', value: stats?.totalNotifications ?? '—',                 color: '#be185d', bg: '#fdf2f8' },
              ].map(s => (
                <div key={s.label} className="stat-card">
                  <div className="stat-icon" style={{ background: s.bg }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s.color} strokeWidth="2.5">
                      <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>
                    </svg>
                  </div>
                  <div className="stat-label">{s.label}</div>
                  <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
                </div>
              ))}
            </div>
            <div className="table-wrap">
              <div className="table-top"><h3>Rendez-vous récents</h3></div>
              <table>
                <thead><tr><th>Client</th><th>Employé</th><th>Service</th><th>Date</th><th>Heure</th><th>Statut</th><th>Actions</th></tr></thead>
                <tbody>
                  {rdvList.slice(0, 6).map(rdv => (
                    <tr key={rdv.id}>
                      <td><strong>{rdv.clientNom}</strong></td>
                      <td>{rdv.employeNom}</td>
                      <td>{rdv.serviceNom}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{rdv.localDate}</td>
                      <td style={{ fontWeight: 600 }}>{rdv.heureDebut}</td>
                      <td><span className={`badge ${SC[rdv.statut]}`}>{SL[rdv.statut]}</span></td>
                      <td><RdvActions rdv={rdv} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Tab 1 : Tous les RDV ── */}
        {tab === 1 && (
          <div className="table-wrap page-enter">
            <div className="table-top">
              <h3>Tous les Rendez-vous</h3>
              <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{rdvList.length} entrées</span>
            </div>
            <table>
              <thead><tr><th>#</th><th>Client</th><th>Employé</th><th>Service</th><th>Date</th><th>Heure</th><th>Tarif</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                {rdvList.map(rdv => (
                  <tr key={rdv.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '.8rem' }}>#{rdv.id}</td>
                    <td><strong>{rdv.clientNom}</strong></td>
                    <td>{rdv.employeNom}</td>
                    <td>{rdv.serviceNom}</td>
                    <td style={{ color: 'var(--text-muted)' }}>{rdv.localDate}</td>
                    <td style={{ fontWeight: 600 }}>{rdv.heureDebut}</td>
                    <td style={{ color: 'var(--primary)', fontWeight: 600 }}>{rdv.serviceTarif ? `${rdv.serviceTarif} MAD` : '—'}</td>
                    <td><span className={`badge ${SC[rdv.statut]}`}>{SL[rdv.statut]}</span></td>
                    <td><RdvActions rdv={rdv} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Tab 2 : Utilisateurs ── */}
        {tab === 2 && (
          <div className="table-wrap page-enter">
            <div className="table-top">
              <h3>Utilisateurs</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{users.length} utilisateurs</span>
                <button className="btn btn-primary btn-sm" onClick={() => setAdminModal(true)}>+ Nouvel Admin</button>
              </div>
            </div>
            <table>
              <thead><tr><th>#</th><th>Nom</th><th>Email</th><th>Rôle</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id}>
                    <td style={{ color: 'var(--text-muted)', fontSize: '.8rem' }}>#{u.id}</td>
                    <td><strong>{u.nom}</strong></td>
                    <td style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                    <td><span className="badge" style={RS[u.role] || {}}>{u.role}</span></td>
                    <td>
                      {u.id !== user?.id && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.id)}>🗑 Supprimer</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Tab 3 : Services ── */}
        {tab === 3 && (
          <div className="page-enter">
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
              <button className="btn btn-primary" onClick={() => { setEditSvc(null); setSvcModal(true); }}>+ Nouveau Service</button>
            </div>
            <div className="table-wrap">
              <div className="table-top">
                <h3>Services</h3>
                <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{services.length} services</span>
              </div>
              <table>
                <thead><tr><th>Nom</th><th>Description</th><th>Durée</th><th>Tarif</th><th>Actions</th></tr></thead>
                <tbody>
                  {services.map(svc => (
                    <tr key={svc.id}>
                      <td><strong>{svc.nom}</strong></td>
                      <td style={{ color: 'var(--text-muted)' }}>{svc.description || '—'}</td>
                      <td>{svc.duree} min</td>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{svc.tarif} MAD</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => { setEditSvc(svc); setSvcModal(true); }}>✏️ Modifier</button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteSvc(svc.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Tab 4 : Employés ── */}
        {tab === 4 && (
          <div className="page-enter">
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
              <button className="btn btn-primary" onClick={() => setEmpModal(true)}>+ Nouvel Employé</button>
            </div>
            <div className="table-wrap">
              <div className="table-top">
                <h3>Employés</h3>
                <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{employes.length} employés</span>
              </div>
              <table>
                <thead><tr><th>#</th><th>Nom</th><th>Email</th><th>Spécialité</th><th>Actions</th></tr></thead>
                <tbody>
                  {employes.map(emp => (
                    <tr key={emp.id}>
                      <td style={{ color: 'var(--text-muted)', fontSize: '.8rem' }}>#{emp.id}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="sidebar-avatar" style={{ width: 30, height: 30, fontSize: '.75rem' }}>{emp.nom?.[0]}</div>
                          <strong>{emp.nom}</strong>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{emp.email}</td>
                      <td>{emp.specialite || '—'}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteEmp(emp.id)}>🗑 Supprimer</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Tab 5 : Horaires / Disponibilités ── */}
        {tab === 5 && (
          <div className="page-enter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: 0 }}>Gestion des horaires</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
                  Configurez les créneaux et signalez les indisponibilités
                </p>
              </div>
              <button className="btn btn-primary" onClick={() => setHoraireModal(true)}>+ Nouveau créneau</button>
            </div>
            <div className="table-wrap">
              <div className="table-top">
                <h3>Créneaux disponibles</h3>
                <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>{horaires.length} créneaux</span>
              </div>
              <table>
                <thead>
                  <tr><th>Employé</th><th>Jour</th><th>Début</th><th>Fin</th><th>Statut</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {horaires.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>Aucun créneau configuré</td></tr>
                  ) : horaires.map(h => (
                    <tr key={h.id}>
                      <td><strong>{employes.find(e => e.id === h.employeId)?.nom || `#${h.employeId}`}</strong></td>
                      <td>{h.jour}</td>
                      <td style={{ fontWeight: 600 }}>{h.heureDebut}</td>
                      <td style={{ fontWeight: 600 }}>{h.heureFin}</td>
                      <td><TypeBadge type={h.type} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {h.type !== 'CONGE' ? (
                            <button className="btn btn-danger btn-sm" onClick={() => handleSignalerIndispo(h.id)}>
                              🚫 Indisponible
                            </button>
                          ) : (
                            <button className="btn btn-success btn-sm" onClick={() => handleRestoreDispo(h.id)}>
                              ✓ Restaurer
                            </button>
                          )}
                          <button className="btn btn-secondary btn-sm" onClick={() => handleDeleteHoraire(h.id)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* ── Modal Modifier RDV ── */}
      {rdvModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setRdvModal(false); }}>
          <div className="modal">
            <h2>✏️ Modifier le RDV #{editRdv?.id}</h2>
            <form onSubmit={handleRdvSave}>
              <div className="form-group">
                <label className="form-label">Date *</label>
                <input ref={rdvDateRef} className="form-input" type="date" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Heure début *</label>
                  <input ref={rdvDebutRef} className="form-input" type="time" />
                </div>
                <div className="form-group">
                  <label className="form-label">Heure fin *</label>
                  <input ref={rdvFinRef} className="form-input" type="time" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setRdvModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Service ── */}
      {svcModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setSvcModal(false); }}>
          <div className="modal">
            <h2>{editSvc ? '✏️ Modifier le service' : '➕ Nouveau service'}</h2>
            <form onSubmit={handleSvcSave}>
              <div className="form-group">
                <label className="form-label">Nom *</label>
                <input ref={svcNomRef} className="form-input" type="text" placeholder="Consultation standard" />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input ref={svcDescRef} className="form-input" type="text" placeholder="Description courte" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Durée (min) *</label>
                  <input ref={svcDureeRef} className="form-input" type="number" placeholder="30" min="5" />
                </div>
                <div className="form-group">
                  <label className="form-label">Tarif (MAD) *</label>
                  <input ref={svcTarifRef} className="form-input" type="number" placeholder="80" min="1" />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSvcModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : (editSvc ? 'Enregistrer' : 'Créer')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Employé ── */}
      {empModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setEmpModal(false); }}>
          <div className="modal">
            <h2>➕ Nouvel Employé</h2>
            <form onSubmit={handleEmpSave}>
              <div className="form-group">
                <label className="form-label">Nom complet *</label>
                <input ref={empNomRef} className="form-input" type="text" placeholder="Sarah Martin" />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input ref={empEmailRef} className="form-input" type="email" placeholder="sarah@exemple.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Mot de passe *</label>
                <input ref={empPwRef} className="form-input" type="password" placeholder="Minimum 6 caractères" />
              </div>
              <div className="form-group">
                <label className="form-label">Spécialité</label>
                <input ref={empSpecRef} className="form-input" type="text" placeholder="Coiffure, Massage..." />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setEmpModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : "Créer l'employé"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Admin ── */}
      {adminModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setAdminModal(false); }}>
          <div className="modal">
            <h2>➕ Nouvel Administrateur</h2>
            <form onSubmit={handleAdminSave}>
              <div className="form-group">
                <label className="form-label">Nom complet *</label>
                <input ref={adminNomRef} className="form-input" type="text" placeholder="Nom Admin" />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input ref={adminEmailRef} className="form-input" type="email" placeholder="admin@exemple.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Mot de passe *</label>
                <input ref={adminPwRef} className="form-input" type="password" placeholder="Minimum 6 caractères" />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setAdminModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : "Créer l'admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal Horaire ── */}
      {horaireModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setHoraireModal(false); }}>
          <div className="modal">
            <h2>➕ Nouveau créneau</h2>
            <form onSubmit={handleHoraireSave}>
              <div className="form-group">
                <label className="form-label">Employé *</label>
                <select className="form-input" value={horaireEmployeId} onChange={e => setHoraireEmployeId(e.target.value)}>
                  <option value="">-- Choisir un employé --</option>
                  {employes.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.nom}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Jour *</label>
                <select ref={horJourRef} className="form-input">
                  {['LUNDI','MARDI','MERCREDI','JEUDI','VENDREDI','SAMEDI','DIMANCHE'].map(j => (
                    <option key={j} value={j}>{j}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Heure début *</label>
                  <input ref={horDebutRef} className="form-input" type="time" />
                </div>
                <div className="form-group">
                  <label className="form-label">Heure fin *</label>
                  <input ref={horFinRef} className="form-input" type="time" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select ref={horTypeRef} className="form-input">
                  <option value="DISPONIBLE">Disponible</option>
                  <option value="OCCUPE">Occupé</option>
                  <option value="CONGE">Congé</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setHoraireModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : 'Ajouter le créneau'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;