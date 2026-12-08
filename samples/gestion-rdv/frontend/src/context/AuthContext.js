import React, { createContext, useContext, useState, useCallback } from 'react';
import { login as apiLogin, register as apiRegister } from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    const role  = localStorage.getItem('role');
    const nom   = localStorage.getItem('nom');
    const id    = localStorage.getItem('id');
    return token ? { token, role, nom, id: Number(id) } : null;
  });

  const login = useCallback(async (email, motDePasse) => {
    const res = await apiLogin(email, motDePasse);
    const { token, role, nom, id } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('role',  role);
    localStorage.setItem('nom',   nom);
    localStorage.setItem('id',    id);
    setUser({ token, role, nom, id: Number(id) });
    return role;
  }, []);

  const register = useCallback(async (nom, email, motDePasse, telephone) => {
    const res = await apiRegister(nom, email, motDePasse, telephone);
    const { token, role, nom: n } = res.data;
    localStorage.setItem('token', token);
    localStorage.setItem('role',  role);
    localStorage.setItem('nom',   n);
    localStorage.setItem('id',    res.data.id || '');
    setUser({ token, role, nom: n, id: res.data.id });
    return role;
  }, []);

  const logout = useCallback(() => {
    localStorage.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
