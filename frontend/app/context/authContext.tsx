"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';

interface AuthContextType {
  user: any;
  isAuthLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  register: (username: string, email: string, password: string, crypto?:string) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkUserLogged = async () => {
      try {
        setIsAuthLoading(true);
        const res = await axios.get("/api/auth/verify-state");
        if (res.data.loggedIn) {
          setUser(res.data);
          // if (!res.data.isActiveInSub && user) {
          //   router.push("/subscription")
          // } enforce in page
        } else {
          setUser(null);
        }
      } catch (error) {
        
      } finally {
        setIsAuthLoading(false);
      }
    };

    checkUserLogged();
  }, []);

  const register = async (
    username: string, display: string, password: string, crypto?:string
  ) => {
    try {
      const res = await axios.post("/api/auth/register",
        { username, display, password, crypto }, {
        headers: { 'Content-Type': 'application/json','X-CSRF-Token': getCookie('csrfToken') }
      });
      setUser({
        id: res.data.userId,
        display: res.data.display
      });
      if (res.status === 201) {
        router.push('/security/question'); // for mvp // align here
      }
    } catch (error) {
    }
  };

  const login = async (username: string, password: string) => {
    try {
      const res = await axios.post("/api/auth/login",
        { username, password }, {
        headers: { 'Content-Type': 'application/json','X-CSRF-Token': getCookie('csrfToken') }
      });
      setUser({
        id: res.data.userId,
        display: res.data.display
      });
      router.push('/profile');
    } catch (error) {
    }
  };

  const logout = async () => {
    try {
      await axios.post("/api/auth/logout", {
        headers: { 'Content-Type': 'application/json','X-CSRF-Token': getCookie('csrfToken') }
      });
      setUser(null);
      router.push('/auth');
    } catch (error) {
    }
  };

  const deleteAccount = async () => {
    try {
      await axios.delete("/api/auth/deactivate", {
        headers: { 'X-CSRF-Token': getCookie('csrfToken') }
      });
      setUser(null);
      router.push("/");
    } catch (error) {
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthLoading,
      login, logout, register, deleteAccount,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const getCookie = (name: string) => {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  if (match) {
    // console.log(match)
    return match[2];
  }
  return null;
};