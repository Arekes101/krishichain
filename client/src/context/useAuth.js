import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/** The signed-in user: { user, loading, login, logout } */
export const useAuth = () => useContext(AuthContext);
