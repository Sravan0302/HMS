import React, { createContext, useState, useEffect, useContext } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from './AuthContext';
import { toast } from 'react-toastify';
import API from '../services/api';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // Fetch past notifications on login
  useEffect(() => {
    const fetchNotifications = async () => {
      if (user) {
        try {
          const response = await API.get('/notifications');
          if (response.data.success) {
            setNotifications(response.data.data);
          }
        } catch (error) {
          console.error('Failed to load notifications:', error.message);
        }
      } else {
        setNotifications([]);
      }
    };

    fetchNotifications();
  }, [user]);

  // Establish socket connection on login
  useEffect(() => {
    let activeSocket = null;

    if (user) {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      activeSocket = io(serverUrl, {
        transports: ['websocket'],
      });

      setSocket(activeSocket);

      activeSocket.on('connect', () => {
        console.log('Socket client connected:', activeSocket.id);
        
        // Register logged in user ID
        activeSocket.emit('register_user', user._id);
        
        // Join specific role-based room (e.g. Doctor, Receptionist)
        activeSocket.emit('join_role_room', user.role);
      });

      // Listen for push notifications
      activeSocket.on('notification', (data) => {
        console.log('Real-time notification received:', data);
        
        // Prepend to notifications list
        setNotifications((prev) => [data, ...prev]);

        // Push toast alert
        toast.info(`${data.title}: ${data.message}`, {
          position: 'top-right',
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        });
      });

      activeSocket.on('disconnect', () => {
        console.log('Socket client disconnected');
      });
    }

    return () => {
      if (activeSocket) {
        activeSocket.disconnect();
      }
      setSocket(null);
    };
  }, [user]);

  // Mark single notification as read
  const markNotificationRead = async (id) => {
    try {
      const response = await API.put(`/notifications/${id}/read`);
      if (response.data.success) {
        setNotifications((prev) =>
          prev.map((notif) => (notif._id === id ? { ...notif, isRead: true } : notif))
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error.message);
    }
  };

  // Mark all notifications as read
  const markAllNotificationsRead = async () => {
    try {
      const response = await API.put('/notifications/read-all');
      if (response.data.success) {
        setNotifications((prev) => prev.map((notif) => ({ ...notif, isRead: true })));
        toast.success('All notifications marked as read');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error.message);
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};
