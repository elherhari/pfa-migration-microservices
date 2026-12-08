import api from './axiosConfig';

// GET /api/rendezvous
export const getAllRdv = () => api.get('/rendezvous');

// GET /api/rendezvous/client/:id
export const getRdvByClient = (clientId) => api.get(`/rendezvous/client/${clientId}`);

// GET /api/rendezvous/employe/:id
export const getRdvByEmploye = (employeId) => api.get(`/rendezvous/employe/${employeId}`);

// POST /api/rendezvous
// body: { clientId, employeId, serviceId, localDate, heureDebut, heureFin }
export const createRdv = (data) => api.post('/rendezvous', data);

// POST /api/rendezvous/auto  — affectation automatique
// body: { clientId, serviceId, localDate }
export const createRdvAuto = (data) => api.post('/rendezvous/auto', data);

// PUT /api/rendezvous/:id/annuler
export const annulerRdv = (id) => api.put(`/rendezvous/${id}/annuler`);

// PUT /api/rendezvous/:id/confirmer
export const confirmerRdv = (id) => api.put(`/rendezvous/${id}/confirmer`);

// DELETE /api/rendezvous/:id
export const deleteRdv = (id) => api.delete(`/rendezvous/${id}`);
