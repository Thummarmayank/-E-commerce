import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api, { setAuthFailureHandler } from "../services/api";

const AuthContext = createContext(null);

const loadUser = () => {
  try {
    const saved = localStorage.getItem("mern_shop_user");
    return saved ? JSON.parse(saved) : null;
  } catch (_error) {
    localStorage.removeItem("mern_shop_user");
    return null;
  }
};

function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  useEffect(() => {
    setAuthFailureHandler(() => {
      setUser(null);
      localStorage.removeItem("mern_shop_user");
    });

    return () => setAuthFailureHandler(null);
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem("mern_shop_user", JSON.stringify(user));
    } else {
      localStorage.removeItem("mern_shop_user");
    }
  }, [user]);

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

  const deliveryRegister = async (payload) => {
    const { data } = await api.post("/auth/delivery/register", payload);
    setUser(data);
    return data;
  };

  const deliveryLogin = async (payload) => {
    const { data } = await api.post("/auth/delivery/login", payload);
    setUser(data);
    return data;
  };

  const refreshUser = useCallback(async () => {
    if (!user?.token) {
      return null;
    }

    const { data } = await api.get("/auth/me", {
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    });

    const nextUser = { ...data, token: user.token };
    setUser(nextUser);
    return nextUser;
  }, [user?.token]);

  const logout = () => setUser(null);

  const value = useMemo(
    () => ({
      adminLogin,
      deliveryLogin,
      deliveryRegister,
      login,
      logout,
      refreshUser,
      register,
      user,
    }),
    [refreshUser, user]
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
