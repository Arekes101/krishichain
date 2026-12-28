import { useEffect, useState } from 'react';
import { userAPI } from '../services/api';
import { AuthContext } from './useAuth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // The session is a cookie that scripts cannot read, so ask the server who is signed in.
  useEffect(() => {
    userAPI
      .me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const logout = async () => {
    setUser(null);
    await userAPI.logout().catch(() => {});
  };

  return <AuthContext.Provider value={{ user, loading, login: setUser, logout }}>{children}</AuthContext.Provider>;
};
