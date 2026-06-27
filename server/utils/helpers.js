const AuditLog = require('../models/AuditLog');
const Notification = require('../models/Notification');
const { sendNotificationToUser, sendNotificationToRole, sendNotificationToAll } = require('../services/socketService');

/**
 * Creates an Audit Log entry in MongoDB
 */
const createAuditLog = async (userId, action, module, details, req = null) => {
  try {
    let ipAddress = '';
    if (req) {
      ipAddress = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    }
    
    await AuditLog.create({
      actor: userId,
      action,
      module,
      details,
      ipAddress,
    });
  } catch (error) {
    console.error(`Audit Logging Failed: ${error.message}`);
  }
};

/**
 * Creates a notification in the DB and dispatches it in real-time via Socket.IO
 */
const createNotification = async ({ recipient, recipientRole = 'All', title, message, type }) => {
  try {
    const notification = await Notification.create({
      recipient,
      recipientRole,
      title,
      message,
      type,
    });

    const wsPayload = {
      _id: notification._id,
      recipient,
      recipientRole,
      title,
      message,
      type,
      isRead: false,
      createdAt: notification.createdAt,
    };

    if (recipient) {
      sendNotificationToUser(recipient.toString(), wsPayload);
    } else if (recipientRole && recipientRole !== 'All') {
      sendNotificationToRole(recipientRole, wsPayload);
    } else {
      sendNotificationToAll(wsPayload);
    }

    return notification;
  } catch (error) {
    console.error(`Notification Dispatch Failed: ${error.message}`);
  }
};

module.exports = {
  createAuditLog,
  createNotification,
};
