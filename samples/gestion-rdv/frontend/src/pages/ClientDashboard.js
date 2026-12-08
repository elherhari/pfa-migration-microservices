import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ToastContainer, useToast } from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import { getRdvByClient, annulerRdv, createRdvAuto } from '../api/rendezvousApi';
import { getAllServices } from '../api/servicesApi';

const SL = { EN_ATTENTE: 'En attente', CONFIRME: 'Confirmé', ANNULE: 'Annulé', TERMINE: 'Terminé' };
const SC = { EN_ATTENTE: 'badge-pending', CONFIRME: 'badge-confirmed', ANNULE: 'badge-cancelled', TERMINE: 'badge-completed' };
const FILTERS = ['ALL', 'EN_ATTENTE', 'CONFIRME', 'ANNULE', 'TERMINE'];

const ClientDashboard = () => {
  const navigate          = useNavigate();
  const { toasts, toast } = useToast();
  const { user }          = useAuth();

  const [rdvList,   setRdvList]   = useState([]);
  const [filter,    setFilter]    = useState('ALL');
  const [loading,   setLoading]   = useState(true);
  const [services,  setServices]  = useState([]);

  // Modal affectation automatique
  const [autoModal,    setAutoModal]    = useState(false);
  const [autoService,  setAutoService]  = useState('');
  const [autoDate,     setAutoDate]     = useState('');
  const [autoLoading,  setAutoLoading]  = useState(false);

  const loadRdv = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const res = await getRdvByClient(user.id);
      setRdvList(res.data);
    } catch {
      toast.error('Impossible de charger vos rendez-vous.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { loadRdv(); }, [loadRdv]);

  useEffect(() => {
    getAllServices().then(r => setServices(r.data)).catch(() => {});
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Annuler ce rendez-vous ?')) return;
    try {
      await annulerRdv(id);
      setRdvList(p => p.map(r => r.id === id ? { ...r, statut: 'ANNULE' } : r));
      toast.success('Rendez-vous annulé avec succès.');
    } catch {
      toast.error("Erreur lors de l'annulation.");
    }
  };

  const handleAutoRdv = async (e) => {
    e.preventDefault();
    if (!autoService || !autoDate) {
      toast.error('Choisissez un service et une date.');
      return;
    }
    setAutoLoading(true);
    try {
      const res = await createRdvAuto({
        clientId:  user.id,
        serviceId: Number(autoService),
        localDate: autoDate,
      });
      setRdvList(p => [...p, res.data]);
      toast.success('RDV affecté automatiquement avec succès !');
      setAutoModal(false);
      setAutoService('');
      setAutoDate('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Aucun créneau disponible pour cette date.');
    } finally {
      setAutoLoading(false);
    }
  };

  const filtered = filter === 'ALL' ? rdvList : rdvList.filter(r => r.statut === filter);
  const active   = rdvList.filter(r => !['ANNULE', 'TERMINE'].includes(r.statut)).length;
  const today    = new Date().toISOString().split('T')[0];

  return (
    <div className="app-layout">
      <Sidebar />
      <ToastContainer toasts={toasts} />
      <main className="main-content page-enter">

        <div className="page-header">
          <div>
            <h1>Mes Rendez-vous</h1>
            <p>{rdvList.length} au total · {active} actif{active > 1 ? 's' : ''}</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => setAutoModal(true)}>
              🤖 RDV Automatique
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/client/nouveau-rdv')}>
              + Nouveau RDV
            </button>
          </div>
        </div>

        {/* Filtres */}
        <div className="filter-pills">
          {FILTERS.map(f => (
            <button key={f} className={`pill${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>
              {f === 'ALL' ? 'Tous' : SL[f]}
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <div className="spinner" style={{ width: 36, height: 36 }} />
          </div>
        )}

        {/* Vide */}
        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <p>Aucun rendez-vous pour ce filtre.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }}
              onClick={() => navigate('/client/nouveau-rdv')}>
              Prendre un RDV
            </button>
          </div>
        )}

        {/* Liste */}
        {!loading && filtered.map((rdv, i) => (
          <div key={rdv.id} className="appt-card"
            style={{ animationDelay: `${i * 0.05}s`, animation: 'pageIn .35s ease both' }}>
            <div className="appt-fields">
              <div className="appt-field">
                <label>Service</label>
                <span>{rdv.serviceNom || '—'}</span>
              </div>
              <div className="appt-field">
                <label>Employé</label>
                <span>{rdv.employeNom || '—'}</span>
              </div>
              <div className="appt-field">
                <label>Date</label>
                <span>{rdv.localDate}</span>
              </div>
              <div className="appt-field">
                <label>Heure</label>
                <span>{rdv.heureDebut} – {rdv.heureFin}</span>
              </div>
              {rdv.serviceTarif && (
                <div className="appt-field">
                  <label>Tarif</label>
                  <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{rdv.serviceTarif} MAD</span>
                </div>
              )}
            </div>
            <div className="appt-actions">
              <span className={`badge ${SC[rdv.statut]}`}>{SL[rdv.statut]}</span>
              {!['ANNULE', 'TERMINE'].includes(rdv.statut) && (
                <button className="btn btn-danger btn-sm" onClick={() => handleCancel(rdv.id)}>
                  Annuler
                </button>
              )}
            </div>
          </div>
        ))}
      </main>

      {/* Modal RDV Automatique */}
      {autoModal && (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setAutoModal(false); }}>
          <div className="modal">
            <h2>🤖 Affectation automatique</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 20 }}>
              Le système choisira automatiquement le meilleur employé disponible pour votre créneau.
            </p>
            <form onSubmit={handleAutoRdv}>
              <div className="form-group">
                <label className="form-label">Service *</label>
                <select
                  className="form-input"
                  value={autoService}
                  onChange={e => setAutoService(e.target.value)}
                  required
                >
                  <option value="">-- Choisir un service --</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.nom} — {s.duree} min — {s.tarif} MAD
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Date souhaitée *</label>
                <input
                  className="form-input"
                  type="date"
                  min={today}
                  value={autoDate}
                  onChange={e => setAutoDate(e.target.value)}
                  required
                />
              </div>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#1d4ed8' }}>
                ℹ️ L'algorithme sélectionnera l'employé avec le moins de RDV ce jour-là.
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }}
                  onClick={() => setAutoModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={autoLoading}>
                  {autoLoading
                    ? <div className="spinner" style={{ width: 16, height: 16 }} />
                    : '🤖 Affecter automatiquement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientDashboard;