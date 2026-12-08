import api from './axiosConfig';

// ── SERVICES ──────────────────────────────────────────────
export const getAllServices   = ()        => api.get('/services');
export const getServiceById   = (id)      => api.get(`/services/${id}`);
export const createService    = (data)    => api.post('/services', data);
export const updateService    = (id, data)=> api.put(`/services/${id}`, data);
export const deleteService    = (id)      => api.delete(`/services/${id}`);

// ── EMPLOYES ──────────────────────────────────────────────
export const getAllEmployes    = ()        => api.get('/employes');
export const getEmployeById   = (id)      => api.get(`/employes/${id}`);
export const getPlanningEmploye = (id)    => api.get(`/employes/${id}/planning`);
export const createEmploye    = (data)    => api.post('/employes', data);
export const deleteEmploye    = (id)      => api.delete(`/employes/${id}`);

// ── UTILISATEURS ──────────────────────────────────────────
export const getAllUtilisateurs = ()      => api.get('/utilisateurs');
export const deleteUtilisateur = (id)    => api.delete(`/utilisateurs/${id}`);

// ── NOTIFICATIONS ─────────────────────────────────────────
export const getNotifByClient  = (id)    => api.get(`/notifications/client/${id}`);
export const getNotifByEmploye = (id)    => api.get(`/notifications/employe/${id}`);
export const marquerNotifLue   = (id)    => api.put(`/notifications/${id}/lire`);

// ── DISPONIBILITES ────────────────────────────────────────
export const getAllDisponibilites = ()         => api.get('/disponibilites');
export const getDispoByEmploye   = (id)       => api.get(`/disponibilites/employe/${id}`);
export const getDispoLibres      = ()         => api.get('/disponibilites/libres');
export const createDispo         = (data)     => api.post('/disponibilites', data);
export const updateDispo         = (id, data) => api.put(`/disponibilites/${id}`, data);
export const deleteDispo         = (id)       => api.delete(`/disponibilites/${id}`);

// ── ADMIN ─────────────────────────────────────────────────
export const getAdminStats    = ()       => api.get('/admin/stats');
export const adminConfirmerRdv = (id)   => api.put(`/admin/rendezvous/${id}/confirmer`);
export const createAdmin = (data) => api.post('/admin/creer-admin', data);
export const adminAnnulerRdv   = (id)   => api.put(`/admin/rendezvous/${id}/annuler`);
