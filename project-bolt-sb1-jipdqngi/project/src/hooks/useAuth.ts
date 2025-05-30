import { create } from 'zustand';
import { jwtDecode } from 'jwt-decode';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => void;
  checkAuth: () => void;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: false,
  isLoading: true,
  
  login: (token: string) => {
    localStorage.setItem('token', token);
    try {
      const decoded = jwtDecode<User & { exp: number }>(token);
      set({ 
        token, 
        user: {
          id: decoded.id,
          email: decoded.email,
          name: decoded.name
        }, 
        isAuthenticated: true,
        isLoading: false 
      });
    } catch (error) {
      console.error('Invalid token:', error);
      set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    }
  },
  
  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null, isAuthenticated: false });
  },
  
  checkAuth: () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isLoading: false, isAuthenticated: false });
      return;
    }
    
    try {
      const decoded = jwtDecode<User & { exp: number }>(token);
      const currentTime = Date.now() / 1000;
      
      if (decoded.exp < currentTime) {
        // Token expired
        localStorage.removeItem('token');
        set({ token: null, user: null, isAuthenticated: false, isLoading: false });
      } else {
        // Valid token
        set({ 
          token, 
          user: {
            id: decoded.id,
            email: decoded.email,
            name: decoded.name
          }, 
          isAuthenticated: true,
          isLoading: false 
        });
      }
    } catch (error) {
      console.error('Invalid token:', error);
      localStorage.removeItem('token');
      set({ token: null, user: null, isAuthenticated: false, isLoading: false });
    }
  }
}));

// Initialize auth state on app load
setTimeout(() => {
  useAuth.getState().checkAuth();
}, 0);