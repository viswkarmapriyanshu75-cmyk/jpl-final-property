const PDFDocument = require('pdfkit');

exports.generateInvoice = (req, res) => {
  const doc = new PDFDocument();
  res.setHeader('Content-Type', 'application/pdf');
  doc.pipe(res);

  doc.fontSize(18).text('Booking Invoice', { align: 'center' });
  doc.moveDown();

  doc.text(`Booking ID: ${req.params.id}`);
  doc.text(`Thank you for booking with JPL Properties`);

  doc.end();
};
