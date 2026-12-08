import api from './axiosConfig';

// POST /api/auth/login
export const login = (email, motDePasse) =>
  api.post('/auth/login', { email, motDePasse });

// POST /api/auth/register
export const register = (nom, email, motDePasse, telephone) =>
  api.post('/auth/register', { nom, email, motDePasse, telephone });
