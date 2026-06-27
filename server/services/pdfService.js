const PDFDocument = require('pdfkit');

/**
 * Helper to build header info for hospital documents
 */
const buildHeader = (doc) => {
  doc
    .fillColor('#1e3a8a')
    .fontSize(20)
    .text('METROPOLITAN GENERAL HOSPITAL', 50, 50, { align: 'left' })
    .fillColor('#4b5563')
    .fontSize(10)
    .text('123 Healthcare Blvd, Medical District, NY 10001', 50, 75)
    .text('Phone: +1 (555) 019-2834 | Email: admin@metrohospital.com', 50, 90)
    .moveDown();

  // Draw a horizontal line divider
  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 110).lineTo(550, 110).stroke();
};

/**
 * Helper to draw footer info
 */
const buildFooter = (doc) => {
  doc
    .strokeColor('#e5e7eb')
    .lineWidth(1)
    .moveTo(50, 700)
    .lineTo(550, 700)
    .stroke();

  doc
    .fillColor('#9ca3af')
    .fontSize(8)
    .text('This is a computer-generated document and does not require a physical signature.', 50, 715, { align: 'center' })
    .text('Thank you for choosing Metropolitan General Hospital.', 50, 730, { align: 'center' });
};

/**
 * Generate Invoice PDF directly into response stream
 */
const generateInvoicePDF = (res, invoice, patient) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  // Stream directly to Express response
  doc.pipe(res);

  // Header
  buildHeader(doc);

  // Document Title
  doc
    .fillColor('#111827')
    .fontSize(16)
    .text('INVOICE / RECEIPT', 50, 130, { align: 'center', underline: true })
    .moveDown();

  // Meta Info Table (Invoice #, Date, Patient Details)
  doc.fontSize(10).fillColor('#374151');
  
  // Left column (Patient Details)
  doc.text('BILL TO:', 50, 170, { bold: true });
  doc.text(`Patient Name: ${patient.name}`, 50, 185);
  doc.text(`Patient ID: ${patient.patientId}`, 50, 200);
  doc.text(`Phone: ${patient.phone}`, 50, 215);
  doc.text(`Address: ${patient.address}`, 50, 230);

  // Right column (Invoice Details)
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 350, 170);
  doc.text(`Invoice Date: ${new Date(invoice.date).toLocaleDateString()}`, 350, 185);
  doc.text(`Payment Status: ${invoice.paymentStatus.toUpperCase()}`, 350, 200);
  doc.text(`Payment Method: ${invoice.paymentMethod}`, 350, 215);

  // Items Table Header
  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 260).lineTo(550, 260).stroke();
  
  doc.fillColor('#1e3a8a').fontSize(10);
  doc.text('Sl No.', 50, 270, { width: 50 });
  doc.text('Description', 110, 270, { width: 300 });
  doc.text('Amount ($)', 450, 270, { width: 100, align: 'right' });

  doc.strokeColor('#9ca3af').lineWidth(1).moveTo(50, 285).lineTo(550, 285).stroke();

  // Billing Items Loop
  doc.fillColor('#374151');
  let currentY = 295;
  invoice.billingItems.forEach((item, index) => {
    doc.text(String(index + 1), 50, currentY, { width: 50 });
    doc.text(item.description, 110, currentY, { width: 300 });
    doc.text(item.amount.toFixed(2), 450, currentY, { width: 100, align: 'right' });
    currentY += 20;
  });

  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, currentY).lineTo(550, currentY).stroke();
  currentY += 10;

  // Calculation Breakdown
  doc.text('Subtotal:', 350, currentY, { width: 100 });
  doc.text(`$${invoice.subTotal.toFixed(2)}`, 450, currentY, { width: 100, align: 'right' });
  currentY += 15;

  if (invoice.discount > 0) {
    doc.text('Discount:', 350, currentY, { width: 100 });
    doc.text(`-$${invoice.discount.toFixed(2)}`, 450, currentY, { width: 100, align: 'right' });
    currentY += 15;
  }

  doc.text(`Tax (GST ${invoice.taxRate}%):`, 350, currentY, { width: 100 });
  doc.text(`$${invoice.taxAmount.toFixed(2)}`, 450, currentY, { width: 100, align: 'right' });
  currentY += 15;

  // Total
  doc.fillColor('#1e3a8a').fontSize(12);
  doc.text('Grand Total:', 350, currentY, { width: 100, bold: true });
  doc.text(`$${invoice.total.toFixed(2)}`, 450, currentY, { width: 100, align: 'right', bold: true });

  // Footer
  buildFooter(doc);

  // Finalize PDF
  doc.end();
};

/**
 * Generate Prescription PDF directly into response stream
 */
const generatePrescriptionPDF = (res, prescription, patient, doctor) => {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });

  // Stream directly to Express response
  doc.pipe(res);

  // Header
  buildHeader(doc);

  // Document Title
  doc
    .fillColor('#111827')
    .fontSize(16)
    .text('MEDICAL PRESCRIPTION', 50, 130, { align: 'center', underline: true })
    .moveDown();

  // Patient and Doctor details
  doc.fontSize(10).fillColor('#374151');
  
  // Left Column (Patient)
  doc.text('PATIENT DETAILS:', 50, 170, { bold: true });
  doc.text(`Name: ${patient.name}`, 50, 185);
  doc.text(`Patient ID: ${patient.patientId}`, 50, 200);
  doc.text(`Age/Gender: ${patient.age} Yrs / ${patient.gender}`, 50, 215);
  doc.text(`Blood Group: ${patient.bloodGroup}`, 50, 230);

  // Right Column (Doctor)
  doc.text('PRESCRIBED BY:', 350, 170, { bold: true });
  doc.text(`Doctor Name: Dr. ${doctor.name}`, 350, 185);
  doc.text(`Specialization: ${doctor.specialization}`, 350, 200);
  doc.text(`Date: ${new Date(prescription.date).toLocaleDateString()}`, 350, 215);

  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 255).lineTo(550, 255).stroke();

  // Diagnosis Section
  doc.fillColor('#1e3a8a').fontSize(11).text('Diagnosis / Symptoms:', 50, 265, { bold: true });
  doc.fillColor('#374151').fontSize(10).text(prescription.diagnosis, 50, 280);

  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, 310).lineTo(550, 310).stroke();

  // RX Symbol
  doc.fillColor('#1e3a8a').fontSize(18).text('Rx', 50, 320, { bold: true });

  // Medicines Table Headers
  doc.fillColor('#1e3a8a').fontSize(9);
  doc.text('Medicine Name', 70, 345, { width: 180, bold: true });
  doc.text('Dosage', 260, 345, { width: 70, bold: true });
  doc.text('Frequency', 340, 345, { width: 80, bold: true });
  doc.text('Duration', 430, 345, { width: 60, bold: true });
  doc.text('Instructions', 500, 345, { width: 50, bold: true });

  doc.strokeColor('#9ca3af').lineWidth(1).moveTo(50, 360).lineTo(550, 360).stroke();

  // Loop Medicines
  doc.fillColor('#374151').fontSize(9);
  let currentY = 370;
  prescription.medicines.forEach((med) => {
    doc.text(med.name, 70, currentY, { width: 180 });
    doc.text(med.dosage, 260, currentY, { width: 70 });
    doc.text(med.frequency, 340, currentY, { width: 80 });
    doc.text(med.duration, 430, currentY, { width: 60 });
    doc.text(med.instructions || 'N/A', 500, currentY, { width: 50 });
    currentY += 25;
  });

  doc.strokeColor('#e5e7eb').lineWidth(1).moveTo(50, currentY).lineTo(550, currentY).stroke();
  currentY += 15;

  // Doctor Advice
  if (prescription.advice) {
    doc.fillColor('#1e3a8a').fontSize(10).text('Doctor\'s Advice / Instructions:', 50, currentY, { bold: true });
    currentY += 15;
    doc.fillColor('#374151').fontSize(9).text(prescription.advice, 50, currentY, { width: 500 });
  }

  // Doctor Signature Placeholder
  doc.fontSize(10).text('Dr. Signature: __________________', 350, 650);

  // Footer
  buildFooter(doc);

  // Finalize PDF
  doc.end();
};

module.exports = {
  generateInvoicePDF,
  generatePrescriptionPDF,
};
