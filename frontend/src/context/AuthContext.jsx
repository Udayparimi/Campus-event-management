import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [restoring, setRestoring] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const clear = () => {
      setUser(null);
      if (import.meta.env.DEV) sessionStorage.removeItem("token");
    };
    window.addEventListener("campus-session-ended", clear);
    async function restore() {
      try {
        if (import.meta.env.PROD) {
          for (const storage of [sessionStorage, localStorage]) {
            storage.removeItem("token");
            storage.removeItem("user");
          }
        }
        const endpoint = import.meta.env.PROD ? "/auth/session" : "/auth/me";
        if (import.meta.env.PROD || sessionStorage.getItem("token")) {
          const { data } = await api.get(endpoint);
          if (active) setUser(data.user);
        }
      } catch {
        if (active) setError("Could not restore sign-in. Check your connection.");
      } finally {
        if (active) setRestoring(false);
      }
    }
    restore();
    return () => {
      active = false;
      window.removeEventListener("campus-session-ended", clear);
    };
  }, []);

  async function authenticate(endpoint, payload) {
    setLoading(true);
    try {
      const { data } = await api.post(endpoint, payload);
      if (import.meta.env.DEV) sessionStorage.setItem("token", data.token);
      setUser(data.user);
    } finally {
      setLoading(false);
    }
  }

  const login = (email, password) => authenticate("/auth/login", { email, password });
  const register = payload => authenticate("/auth/register", payload);

  const logout = async () => {
    try {
      if (import.meta.env.PROD) await api.post("/auth/logout", {});
      else sessionStorage.removeItem("token");
      setUser(null);
      return true;
    } catch {
      window.alert("Sign-out could not be confirmed. Reconnect and try again.");
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, error, setError }}>
      {restoring ? <p role="status" className="p-6">Opening campus events…</p> : children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
