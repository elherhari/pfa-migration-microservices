import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ToastContainer, useToast } from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import { getRdvByEmploye } from '../api/rendezvousApi';
import {
  getNotifByEmploye, marquerNotifLue,
  getDispoByEmploye, createDispo, deleteDispo
} from '../api/servicesApi';

const SL = { EN_ATTENTE: 'En attente', CONFIRME: 'Confirmé', ANNULE: 'Annulé', TERMINE: 'Terminé' };
const SC = { EN_ATTENTE: 'badge-pending', CONFIRME: 'badge-confirmed', ANNULE: 'badge-cancelled', TERMINE: 'badge-completed' };
const JOURS = ['LUNDI','MARDI','MERCREDI','JEUDI','VENDREDI','SAMEDI','DIMANCHE'];
const TYPES = ['DISPONIBLE','OCCUPE','CONGE'];
const TC = { DISPONIBLE: '#16a34a', OCCUPE: '#d97706', CONGE: '#dc2626' };
const TB = { DISPONIBLE: '#f0fdf4', OCCUPE: '#fffbeb', CONGE: '#fef2f2' };

const TAB_PATHS = {
  planning: '/employe',
  dispos:   '/employe/disponibilites',
  notifs:   '/employe/notifications',
};

const EmployeDashboard = ({ defaultTab = 'planning' }) => {
  const { toasts, toast } = useToast();
  const { user }          = useAuth();
  const navigate          = useNavigate();
  const location          = useLocation();
  const dateRef           = useRef();
  const jourRef           = useRef();
  const debutRef          = useRef();
  const finRef            = useRef();
  const typeRef           = useRef();

  const [rdvList,    setRdvList]    = useState([]);
  const [notifs,     setNotifs]     = useState([]);
  const [dispos,     setDispos]     = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [tab,        setTab]        = useState(defaultTab);
  const [loading,    setLoading]    = useState(true);
  const [dispoModal, setDispoModal] = useState(false);
  const [saving,     setSaving]     = useState(false);

  // Sync tab when URL changes (sidebar click)
  useEffect(() => {
    if (location.pathname.includes('/disponibilites')) setTab('dispos');
    else if (location.pathname.includes('/notifications')) setTab('notifs');
    else setTab('planning');
  }, [location.pathname]);

  const handleTabChange = (newTab) => {
    setTab(newTab);
    navigate(TAB_PATHS[newTab]);
  };

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const [rdvRes, notifRes, dispoRes] = await Promise.all([
        getRdvByEmploye(user.id),
        getNotifByEmploye(user.id),
        getDispoByEmploye(user.id),
      ]);
      setRdvList(rdvRes.data);
      setNotifs(notifRes.data);
      setDispos(dispoRes.data);
    } catch {
      toast.error('Erreur lors du chargement des données.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleLireNotif = async (id) => {
    try {
      await marquerNotifLue(id);
      setNotifs(p => p.map(n => n.id === id ? { ...n, statut: 'LU' } : n));
    } catch { toast.error('Erreur lors de la mise à jour.'); }
  };

  const handleSaveDispo = async (e) => {
    e.preventDefault();
    const jour  = jourRef.current?.value;
    const debut = debutRef.current?.value;
    const fin   = finRef.current?.value;
    const type  = typeRef.current?.value;
    if (!jour || !debut || !fin) { toast.error('Remplissez tous les champs.'); return; }
    if (debut >= fin) { toast.error("L'heure de fin doit être après l'heure de début."); return; }
    setSaving(true);
    try {
      const res = await createDispo({
        employeId: user.id,
        jour,
        heureDebut: debut,
        heureFin: fin,
        type: type || 'DISPONIBLE'
      });
      setDispos(p => [...p, res.data]);
      toast.success('Créneau ajouté avec succès.');
      setDispoModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || "Erreur lors de l'ajout.");
    } finally { setSaving(false); }
  };

  const handleDeleteDispo = async (id) => {
    if (!window.confirm('Supprimer ce créneau ?')) return;
    try {
      await deleteDispo(id);
      setDispos(p => p.filter(d => d.id !== id));
      toast.success('Créneau supprimé.');
    } catch { toast.error('Erreur suppression.'); }
  };

  const today    = new Date().toISOString().split('T')[0];
  const todayRdv = rdvList.filter(r => r.localDate === today);
  const upcoming = rdvList.filter(r => r.localDate > today && r.statut !== 'ANNULE');
  const done     = rdvList.filter(r => r.statut === 'TERMINE');
  const filtered = dateFilter ? rdvList.filter(r => r.localDate === dateFilter) : rdvList;
  const unread   = notifs.filter(n => n.statut !== 'LU').length;

  return (
    <div className="app-layout">
      <Sidebar />
      <ToastContainer toasts={toasts} />
      <main className="main-content page-enter">

        <div className="page-header">
          <div>
            <h1>Mon Planning</h1>
            <p>Bienvenue, <strong>{user?.nom}</strong> — {new Date().toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' })}</p>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          {[
            { label: "Aujourd'hui", value: todayRdv.length, color: '#2563eb', bg: '#eff6ff' },
            { label: 'À venir',     value: upcoming.length, color: '#16a34a', bg: '#f0fdf4' },
            { label: 'Terminés',    value: done.length,     color: '#0284c7', bg: '#f0f9ff' },
            { label: 'Total',       value: rdvList.length,  color: '#6d28d9', bg: '#f5f3ff' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.bg }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={s.color} strokeWidth="2.5">
                  <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
              </div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value" style={{ color: s.color }}>{String(s.value).padStart(2,'0')}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab-btn${tab === 'planning' ? ' active' : ''}`}
            onClick={() => handleTabChange('planning')}>
            📅 Mon Planning
          </button>
          <button className={`tab-btn${tab === 'dispos' ? ' active' : ''}`}
            onClick={() => handleTabChange('dispos')}>
            🕐 Mes Disponibilités
          </button>
          <button className={`tab-btn${tab === 'notifs' ? ' active' : ''}`}
            onClick={() => handleTabChange('notifs')}>
            🔔 Notifications {unread > 0 && <span className="notif-badge">{unread}</span>}
          </button>
        </div>

        {loading && (
          <div style={{ display:'flex', justifyContent:'center', padding:60 }}>
            <div className="spinner" style={{ width:36, height:36 }} />
          </div>
        )}

        {/* Tab Planning */}
        {!loading && tab === 'planning' && (
          <div className="page-enter">
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
              <input ref={dateRef} type="date" className="form-input"
                style={{ maxWidth:200, colorScheme:'light' }}
                onChange={e => setDateFilter(e.target.value)} />
              {dateFilter && (
                <button className="btn btn-secondary btn-sm"
                  onClick={() => { setDateFilter(''); if (dateRef.current) dateRef.current.value=''; }}>
                  Tout afficher
                </button>
              )}
            </div>
            <div className="table-wrap">
              <div className="table-top">
                <h3>Liste des Rendez-vous</h3>
                <span style={{ fontSize:'.8rem', color:'var(--text-muted)' }}>
                  {filtered.length} entrée{filtered.length > 1 ? 's' : ''}
                </span>
              </div>
              {filtered.length === 0 ? (
                <div className="empty-state"><p>Aucun rendez-vous pour cette date.</p></div>
              ) : (
                <table>
                  <thead>
                    <tr><th>Client</th><th>Service</th><th>Date</th><th>Début</th><th>Fin</th><th>Tarif</th><th>Statut</th></tr>
                  </thead>
                  <tbody>
                    {filtered.map(rdv => (
                      <tr key={rdv.id}>
                        <td><strong>{rdv.clientNom || '—'}</strong></td>
                        <td>{rdv.serviceNom || '—'}</td>
                        <td style={{ color:'var(--text-muted)' }}>{rdv.localDate}</td>
                        <td style={{ fontWeight:600 }}>{rdv.heureDebut}</td>
                        <td style={{ color:'var(--text-muted)' }}>{rdv.heureFin}</td>
                        <td style={{ color:'var(--primary)', fontWeight:600 }}>
                          {rdv.serviceTarif ? `${rdv.serviceTarif} MAD` : '—'}
                        </td>
                        <td><span className={`badge ${SC[rdv.statut]}`}>{SL[rdv.statut]}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Tab Disponibilités */}
        {!loading && tab === 'dispos' && (
          <div className="page-enter">
            <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:16 }}>
              <button className="btn btn-primary" onClick={() => setDispoModal(true)}>
                + Ajouter un créneau
              </button>
            </div>
            <div className="table-wrap">
              <div className="table-top">
                <h3>Mes Disponibilités</h3>
                <span style={{ fontSize:'.8rem', color:'var(--text-muted)' }}>
                  {dispos.length} créneau{dispos.length > 1 ? 'x' : ''}
                </span>
              </div>
              {dispos.length === 0 ? (
                <div className="empty-state">
                  <p>Aucun créneau configuré.</p>
                  <button className="btn btn-primary btn-sm" style={{ marginTop:12 }}
                    onClick={() => setDispoModal(true)}>
                    Ajouter un créneau
                  </button>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr><th>Jour</th><th>Heure début</th><th>Heure fin</th><th>Type</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {dispos.map(d => (
                      <tr key={d.id}>
                        <td><strong>{d.jour}</strong></td>
                        <td>{d.heureDebut}</td>
                        <td>{d.heureFin}</td>
                        <td>
                          <span className="badge" style={{
                            background: TB[d.type] || '#f1f5f9',
                            color: TC[d.type] || '#334155'
                          }}>
                            {d.type}
                          </span>
                        </td>
                        <td>
                          <button className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteDispo(d.id)}>
                            🗑 Supprimer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* Tab Notifications */}
        {!loading && tab === 'notifs' && (
          <div className="page-enter">
            {notifs.length === 0 ? (
              <div className="empty-state"><p>Aucune notification.</p></div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {notifs.map(n => (
                  <div key={n.id} className={`notif-card${n.statut === 'LU' ? ' read' : ''}`}>
                    <div className="notif-icon">🔔</div>
                    <div className="notif-body">
                      <p className="notif-msg">{n.message}</p>
                      <span className="notif-date">
                        {new Date(n.dateEnvoi).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    {n.statut !== 'LU' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => handleLireNotif(n.id)}>
                        Marquer lu
                      </button>
                    )}
                    {n.statut === 'LU' && (
                      <span className="badge badge-confirmed" style={{ fontSize:'.7rem' }}>Lu</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modal Disponibilité */}
      {dispoModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setDispoModal(false); }}>
          <div className="modal">
            <h2>🕐 Ajouter un créneau</h2>
            <p style={{ fontSize:13, color:'var(--text-muted)', marginBottom:16 }}>
              Configurez votre disponibilité ou signalez une indisponibilité.
            </p>
            <form onSubmit={handleSaveDispo}>
              <div className="form-group">
                <label className="form-label">Jour *</label>
                <select ref={jourRef} className="form-input">
                  {JOURS.map(j => <option key={j} value={j}>{j}</option>)}
                </select>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                <div className="form-group">
                  <label className="form-label">Heure début *</label>
                  <input ref={debutRef} className="form-input" type="time" />
                </div>
                <div className="form-group">
                  <label className="form-label">Heure fin *</label>
                  <input ref={finRef} className="form-input" type="time" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select ref={typeRef} className="form-input">
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ display:'flex', gap:12, marginTop:8 }}>
                <button type="button" className="btn btn-secondary" style={{ flex:1 }}
                  onClick={() => setDispoModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex:2 }} disabled={saving}>
                  {saving ? <div className="spinner" style={{ width:16, height:16 }} /> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeDashboard;