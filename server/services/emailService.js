const getTransporter = require('../config/nodemailer');

const sendEmail = async (options) => {
  const transporter = getTransporter();
  
  const mailOptions = {
    from: process.env.SMTP_FROM || '"Enterprise HMS" <no-reply@hms-system.com>',
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`Email Send Error: ${error.message}`);
    // Do not crash the application, return false
    return false;
  }
};

const sendWelcomeEmail = async (user, passwordText) => {
  return await sendEmail({
    to: user.email,
    subject: 'Welcome to Enterprise Hospital Management System',
    html: `
      <h2>Welcome, ${user.name}!</h2>
      <p>Your account has been created successfully in the Hospital Management System.</p>
      <p><strong>Username/Email:</strong> ${user.email}</p>
      ${passwordText ? `<p><strong>Temporary Password:</strong> ${passwordText}</p>` : ''}
      <p><strong>Assigned Role:</strong> ${user.role}</p>
      <br/>
      <p>Please log in and update your password immediately.</p>
      <p>Regards,<br/>Hospital Administration</p>
    `,
  });
};

const sendAppointmentEmail = async (patient, doctor, appointment) => {
  const formattedDate = new Date(appointment.date).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return await sendEmail({
    to: patient.email || patient.user?.email,
    subject: `Appointment Status Update: ${appointment.status}`,
    html: `
      <h2>Appointment Notice</h2>
      <p>Dear ${patient.name},</p>
      <p>Your appointment with <strong>Dr. ${doctor.name}</strong> (${doctor.specialization}) has been updated.</p>
      <table style="border: 1px solid #ddd; padding: 10px; width: 100%; border-collapse: collapse;">
        <tr><td style="padding: 5px;"><strong>Appointment Date:</strong></td><td style="padding: 5px;">${formattedDate}</td></tr>
        <tr><td style="padding: 5px;"><strong>Time Slot:</strong></td><td style="padding: 5px;">${appointment.timeSlot}</td></tr>
        <tr><td style="padding: 5px;"><strong>Queue Number:</strong></td><td style="padding: 5px;">${appointment.queueNumber}</td></tr>
        <tr><td style="padding: 5px;"><strong>Status:</strong></td><td style="padding: 5px;"><strong>${appointment.status}</strong></td></tr>
      </table>
      <p>Thank you for choosing our services.</p>
      <p>Regards,<br/>HMS Team</p>
    `,
  });
};

const sendPasswordResetEmail = async (email, resetUrl) => {
  return await sendEmail({
    to: email,
    subject: 'Password Reset Request',
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset for your Hospital Management account.</p>
      <p>Please click the button below to reset your password. This link is valid for 10 minutes.</p>
      <div style="margin: 20px 0;">
        <a href="${resetUrl}" style="background-color: #3b82f6; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
      </div>
      <p>If you did not request this, please ignore this email.</p>
      <p>Link: <a href="${resetUrl}">${resetUrl}</a></p>
      <p>Regards,<br/>HMS Security</p>
    `,
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendAppointmentEmail,
  sendPasswordResetEmail,
};
