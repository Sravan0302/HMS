const { Server } = require('socket.io');

let io = null;
const userSockets = new Map(); // Map to store userId -> socketId

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: '*', // Allow all origins for local testing, modify for production
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket Connected: ${socket.id}`);

    // Join a specific room based on User ID
    socket.on('register_user', (userId) => {
      if (userId) {
        socket.userId = userId;
        userSockets.set(userId, socket.id);
        console.log(`User Registered on Socket: User ${userId} -> Socket ${socket.id}`);
      }
    });

    // Join a room based on Role (e.g., Doctor, Pharmacist, Admin)
    socket.on('join_role_room', (role) => {
      if (role) {
        socket.join(role);
        console.log(`Socket ${socket.id} joined role room: ${role}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket Disconnected: ${socket.id}`);
      if (socket.userId) {
        userSockets.delete(socket.userId);
      }
    });
  });

  return io;
};

// Send real-time notification to a specific user
const sendNotificationToUser = (userId, notificationData) => {
  if (io && userId) {
    const socketId = userSockets.get(userId);
    if (socketId) {
      io.to(socketId).emit('notification', notificationData);
      console.log(`Notification sent to User ${userId} via socket`);
      return true;
    }
  }
  return false;
};

// Send real-time notification to all users of a specific role
const sendNotificationToRole = (role, notificationData) => {
  if (io && role) {
    io.to(role).emit('notification', notificationData);
    console.log(`Notification sent to Role Room: ${role}`);
    return true;
  }
  return false;
};

// Send real-time notification to all connected users
const sendNotificationToAll = (notificationData) => {
  if (io) {
    io.emit('notification', notificationData);
    console.log('Notification broadcasted to all users');
    return true;
  }
  return false;
};

module.exports = {
  initSocket,
  sendNotificationToUser,
  sendNotificationToRole,
  sendNotificationToAll,
};
