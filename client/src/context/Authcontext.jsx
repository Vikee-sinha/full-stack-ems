import {useState, useEffect, useContext, createContext, useCallback} from "react";
import api from "../api/axios";

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const[user, setUser] = useState(null);
    const[token, setToken] = useState(localStorage.getItem("token"));
    const[loading, setLoading] = useState(true);

    const refreshSession = async () => {
        const storedToken = localStorage.getItem("token");
        if(!storedToken) {
            setUser(null);
            setToken(null);
            setLoading(false);
            return;
        }
        try{
            const {data} = await api.get("/auth/session")
            setUser(data.user);
        }catch(error) {
            localStorage.removeItem("token");
            setUser(null);
            setToken(null);
        }finally {
            setLoading(false);
            
        }
    }
    useEffect(() => {
        refreshSession();
    }, []);

    const login = async (email, password, role_type) => {
            const {data} = await api.post("/auth/login", {email, password, role_type});
            localStorage.setItem("token", data.token);
            setToken(data.token);
            setUser(data.user);
            return data.user;
    }

    const logout = () => {
        localStorage.removeItem("token");
        setUser(null);
        setToken(null);
    }
    const updateUser = useCallback((updates) => {
        setUser((currentUser) => currentUser ? { ...currentUser, ...updates } : currentUser)
    }, [])
    const value={user, token, loading, login, logout, refreshSession, updateUser}
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
