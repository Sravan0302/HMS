import React, { createContext, useState, useEffect } from 'react';
import API from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check if user is logged in on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      const storedProfile = localStorage.getItem('profile');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        if (storedProfile) {
          setProfile(JSON.parse(storedProfile));
        }

        try {
          // Fetch fresh user profile details from backend to confirm session is still valid
          const response = await API.get('/auth/me');
          if (response.data.success) {
            setUser(response.data.user);
            setProfile(response.data.profile);
            localStorage.setItem('user', JSON.stringify(response.data.user));
            if (response.data.profile) {
              localStorage.setItem('profile', JSON.stringify(response.data.profile));
            }
          }
        } catch (error) {
          console.error('Session validation failed:', error.message);
          // Token is likely invalid/expired, clear it
          logout();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  // Login handler
  const login = async (email, password) => {
    setLoading(true);
    try {
      const response = await API.post('/auth/login', { email, password });
      if (response.data.success) {
        const { token: receivedToken, user: receivedUser, profile: receivedProfile } = response.data;
        
        localStorage.setItem('token', receivedToken);
        localStorage.setItem('user', JSON.stringify(receivedUser));
        if (receivedProfile) {
          localStorage.setItem('profile', JSON.stringify(receivedProfile));
        }

        setToken(receivedToken);
        setUser(receivedUser);
        setProfile(receivedProfile);
        
        return { success: true };
      }
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Invalid email or password. Please try again.',
      };
    } finally {
      setLoading(false);
    }
  };

  // Register handler
  const register = async (patientData) => {
    setLoading(true);
    try {
      const response = await API.post('/auth/register', patientData);
      if (response.data.success) {
        const { token: receivedToken, user: receivedUser, profile: receivedProfile } = response.data;

        localStorage.setItem('token', receivedToken);
        localStorage.setItem('user', JSON.stringify(receivedUser));
        if (receivedProfile) {
          localStorage.setItem('profile', JSON.stringify(receivedProfile));
        }

        setToken(receivedToken);
        setUser(receivedUser);
        setProfile(receivedProfile);

        return { success: true };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Please check details.',
      };
    } finally {
      setLoading(false);
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('profile');
    
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  // Update profile in state
  const updateProfileState = (updatedUser, updatedProfile) => {
    if (updatedUser) {
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
    if (updatedProfile) {
      setProfile(updatedProfile);
      localStorage.setItem('profile', JSON.stringify(updatedProfile));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        login,
        register,
        logout,
        updateProfileState,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
