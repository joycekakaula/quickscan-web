import { createContext, useContext, useState } from "react";
import { Navigate } from "react-router-dom";
import { getSession, login as apiLogin, logout as apiLogout } from "../services/authApi";
import { canAccess, landingPath } from "../data/roles";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSession());

  async function login(email, password) {
    const u = await apiLogin(email, password);
    setUser(u);
    return u;
  }

  function logout() {
    apiLogout();
    setUser(null);
  }

  const isSuper = !!user && user.role === "superadmin";

  const value = {
    user,
    login,
    logout,
    isSuper,
    can: (page) => !!user && !isSuper && canAccess(user.role, page, user.modules),
    landing: !user
      ? "/admin/login"
      : isSuper
        ? "/super"
        : landingPath(user.role, user.modules),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

// Business dashboard pages: not logged in goes to login, the Super Admin goes to /super,
// and staff without access go to their own page.
export function RequireAuth({ page, children }) {
  const { user, isSuper, can, landing } = useAuth();

  if (!user) return <Navigate to="/admin/login" replace />;
  if (isSuper) return <Navigate to="/super" replace />;
  if (page && !can(page)) return <Navigate to={landing} replace />;
  return children;
}

// Super Admin pages: only the platform owners may open these.
export function RequireSuper({ children }) {
  const { user, isSuper, landing } = useAuth();

  if (!user) return <Navigate to="/super/login" replace />;
  if (!isSuper) return <Navigate to={landing} replace />;
  return children;
}