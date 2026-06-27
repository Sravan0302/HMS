const Notification = require('../models/Notification');

/**
 * @desc    Get user notifications (filtered by user ID or user Role)
 * @route   GET /api/notifications
 * @access  Private
 */
const getNotifications = async (req, res, next) => {
  try {
    // Find notifications sent directly to the user OR sent to their role OR broadcast to 'All'
    const notifications = await Notification.find({
      $or: [
        { recipient: req.user.id },
        { recipientRole: req.user.role },
        { recipientRole: 'All' }
      ]
    }).sort({ createdAt: -1 }).limit(50); // limit to last 50 notifications

    res.status(200).json({ success: true, count: notifications.length, data: notifications });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark a notification as read
 * @route   PUT /api/notifications/:id/read
 * @access  Private
 */
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    notification.isRead = true;
    await notification.save();

    res.status(200).json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Mark all notifications for the user as read
 * @route   PUT /api/notifications/read-all
 * @access  Private
 */
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      {
        $or: [
          { recipient: req.user.id },
          { recipientRole: req.user.role },
          { recipientRole: 'All' }
        ],
        isRead: false
      },
      { isRead: true }
    );

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
};
