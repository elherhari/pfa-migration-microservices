import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { ToastContainer, useToast } from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import { getAllEmployes, getAllServices } from '../api/servicesApi';
import { createRdv } from '../api/rendezvousApi';

const TIMES = [
  '08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30',
  '12:00','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00',
];

const addMin = (t, m) => {
  const [h, mn] = t.split(':').map(Number);
  const tot = h * 60 + mn + m;
  return `${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`;
};

const NouveauRDV = () => {
  const navigate          = useNavigate();
  const { toasts, toast } = useToast();
  const { user }          = useAuth();

  const dateRef = useRef();
  const noteRef = useRef();

  const [employes,   setEmployes]   = useState([]);
  const [services,   setServices]   = useState([]);
  const [employeId,  setEmployeId]  = useState('');
  const [serviceId,  setServiceId]  = useState('');
  const [heure,      setHeure]      = useState('');
  const [errors,     setErrors]     = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loadingEmp, setLoadingEmp] = useState(true);

  const selectedService = services.find(s => String(s.id) === String(serviceId));

  useEffect(() => {
    Promise.all([getAllEmployes(), getAllServices()])
      .then(([empRes, svcRes]) => {
        setEmployes(empRes.data);
        setServices(svcRes.data);
      })
      .catch(() => toast.error('Impossible de charger les données.'))
      .finally(() => setLoadingEmp(false));
  }, []);

  const validate = () => {
    const errs  = {};
    const date  = dateRef.current?.value || '';
    const today = new Date().toISOString().split('T')[0];
    if (!serviceId)        errs.service = 'Choisissez un service';
    if (!employeId)        errs.employe = 'Choisissez un employé';
    if (!date)             errs.date    = 'Choisissez une date';
    else if (date < today) errs.date    = 'La date doit être dans le futur';
    if (!heure)            errs.heure   = 'Choisissez une heure';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    const date     = dateRef.current.value;
    const duree    = selectedService?.duree || 30;
    const heureFin = addMin(heure, duree);

    const payload = {
      clientId:  user.id,
      employeId: Number(employeId),
      serviceId: Number(serviceId),
      localDate:  date,
      heureDebut: heure + ':00',
      heureFin:   heureFin + ':00',
    };

    setSubmitting(true);
    try {
      await createRdv(payload);
      toast.success('Rendez-vous créé avec succès !');
      setTimeout(() => navigate('/client'), 1400);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la création du RDV.');
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="app-layout">
      <Sidebar />
      <ToastContainer toasts={toasts} />
      <main className="main-content page-enter">

        <div className="page-header">
          <div>
            <h1>Nouveau Rendez-vous</h1>
            <p>Remplissez les informations pour réserver votre créneau</p>
          </div>
          <button className="btn btn-secondary" onClick={() => navigate('/client')}>
            ← Retour
          </button>
        </div>

        <div style={{ maxWidth: 720, margin: '0 auto' }}>
          <form onSubmit={handleSubmit}>

            {/* Service */}
            <div style={{ background: 'white', borderRadius: 16, padding: '1.5rem', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  <span style={{ marginRight: 6 }}>✂️</span> Service souhaité *
                </label>
                <select
                  className={`form-input${errors.service ? ' error' : ''}`}
                  value={serviceId}
                  onChange={e => { setServiceId(e.target.value); setErrors(p => ({ ...p, service: '' })); }}
                >
                  <option value="">-- Choisir un service --</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.nom} — {s.duree} min — {s.tarif} MAD
                    </option>
                  ))}
                </select>
                {errors.service && <p className="form-error">{errors.service}</p>}

                {/* Détails service sélectionné */}
                {selectedService && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <div style={{ background: '#f0f9ff', borderRadius: 8, padding: '10px 14px' }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Durée</div>
                      <div style={{ fontWeight: 700, color: '#0284c7' }}>{selectedService.duree} min</div>
                    </div>
                    <div style={{ background: '#f0fdf4', borderRadius: 8, padding: '10px 14px' }}>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Tarif</div>
                      <div style={{ fontWeight: 700, color: '#16a34a' }}>{selectedService.tarif} MAD</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Employé */}
            <div style={{ background: 'white', borderRadius: 16, padding: '1.5rem', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  <span style={{ marginRight: 6 }}>👤</span> Employé *
                </label>
                {loadingEmp ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0' }}>
                    <div className="spinner" style={{ width: 18, height: 18 }} />
                    <span style={{ color: 'var(--text-muted)', fontSize: '.85rem' }}>Chargement...</span>
                  </div>
                ) : (
                  <div className="employe-grid">
                    {employes.map(emp => (
                      <button
                        key={emp.id}
                        type="button"
                        className={`employe-card${String(employeId) === String(emp.id) ? ' selected' : ''}`}
                        onClick={() => { setEmployeId(emp.id); setErrors(p => ({ ...p, employe: '' })); }}
                      >
                        <div className="employe-avatar">{emp.nom[0]}</div>
                        <div>
                          <div className="employe-nom">{emp.nom}</div>
                          {emp.specialite && <div className="employe-spec">{emp.specialite}</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
                {errors.employe && <p className="form-error">{errors.employe}</p>}
              </div>
            </div>

            {/* Date & Heure */}
            <div style={{ background: 'white', borderRadius: 16, padding: '1.5rem', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div className="form-group">
                <label className="form-label">
                  <span style={{ marginRight: 6 }}>📅</span> Date *
                </label>
                <input
                  ref={dateRef}
                  className={`form-input${errors.date ? ' error' : ''}`}
                  type="date"
                  min={today}
                  style={{ colorScheme: 'light' }}
                  onChange={() => setErrors(p => ({ ...p, date: '' }))}
                />
                {errors.date && <p className="form-error">{errors.date}</p>}
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  <span style={{ marginRight: 6 }}>🕐</span> Heure de début *
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                  {TIMES.map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => { setHeure(t); setErrors(p => ({ ...p, heure: '' })); }}
                      style={{
                        padding: '7px 14px',
                        borderRadius: 8,
                        border: heure === t ? '2px solid var(--primary)' : '1.5px solid #e2e8f0',
                        background: heure === t ? 'var(--primary)' : 'white',
                        color: heure === t ? 'white' : '#374151',
                        fontWeight: heure === t ? 700 : 400,
                        cursor: 'pointer',
                        fontSize: 13,
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {heure && selectedService && (
                  <div style={{ marginTop: 10, fontSize: 13, color: '#16a34a', fontWeight: 500 }}>
                    ✓ Fin prévue : {addMin(heure, selectedService.duree || 30)}
                  </div>
                )}
                {errors.heure && <p className="form-error">{errors.heure}</p>}
              </div>
            </div>

            {/* Note */}
            <div style={{ background: 'white', borderRadius: 16, padding: '1.5rem', marginBottom: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">
                  <span style={{ marginRight: 6 }}>📝</span> Note (optionnel)
                </label>
                <textarea
                  ref={noteRef}
                  className="form-input"
                  placeholder="Précisions supplémentaires pour votre rendez-vous..."
                  rows={3}
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>

            {/* Boutons */}
            <div style={{ display: 'flex', gap: 12 }}>
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }}
                onClick={() => navigate('/client')}>
                Annuler
              </button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={submitting}>
                {submitting
                  ? <div className="spinner" style={{ width: 18, height: 18 }} />
                  : '✓ Confirmer le RDV →'}
              </button>
            </div>

          </form>
        </div>
      </main>
    </div>
  );
};

export default NouveauRDV;