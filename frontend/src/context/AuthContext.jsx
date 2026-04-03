import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

const loadUser = () => {
  const saved = localStorage.getItem("mern_shop_user");
  return saved ? JSON.parse(saved) : null;
};

function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  useEffect(() => {
    if (user) {
      localStorage.setItem("mern_shop_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("mern_shop_user");
    }
  }, [user]);

  const requestRegistrationOtp = async (payload) => {
    const { data } = await api.post("/auth/register/request-otp", payload);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    setUser(data);
    return data;
  };

  const login = async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    setUser(data);
    return data;
  };

  const adminLogin = async (payload) => {
    const { data } = await api.post("/auth/admin/login", payload);
    setUser(data);
    return data;
  };

  const logout = () => setUser(null);

  const value = useMemo(
    () => ({ user, requestRegistrationOtp, register, login, adminLogin, logout }),
    [user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export { AuthProvider, useAuth };
