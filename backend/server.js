const express     = require('express');
const mongoose    = require('mongoose');
const cors        = require('cors');
const PDFDocument = require('pdfkit');
const nodemailer  = require('nodemailer');
const bcrypt      = require('bcrypt');
const jwt         = require('jsonwebtoken');
const path        = require('path');        // ✅ ADDED
const fs          = require('fs');          // ✅ ADDED
const multer      = require('multer');      // ✅ ADDED

// ─── Routes ───────────────────────────────
const contactRoutes = require('./src/routes/Contact.routes');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ✅ ADDED — Uploaded images serve karo (public access)
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use('/uploads', express.static(uploadDir));

// ─── Register Routes ──────────────────────
app.use('/api/contacts', contactRoutes);

// ─────────────────────────────────────────
// MongoDB Connect
// ─────────────────────────────────────────
mongoose.connect('mongodb://localhost:27017/jpl_properties')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Error:', err));

const JWT_SECRET     = 'luxury_rental_secret_2024';
const ADMIN_EMAIL    = 'admin@luxuryrental.com';
const ADMIN_PASSWORD = 'Admin@1234';
const ADMIN_NAME     = 'Super Admin';

// ─────────────────────────────────────────
// Schemas & Models
// ─────────────────────────────────────────

const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName:  { type: String, default: '' },
  email:     { type: String, required: true, unique: true },
  phone:     { type: String, default: '' },
  city:      { type: String, default: '' },
  photoUrl:  { type: String, default: '' },
  password:  { type: String, required: true },
  role:      { type: String, default: 'user' },
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', UserSchema);

const ApplicationSchema = new mongoose.Schema({
  firstName:     { type: String, required: true },
  lastName:      { type: String, required: true },
  email:         { type: String, required: true },
  phone:         { type: String, required: true },
  address:       String,
  city:          String,
  state:         String,
  evicted:       String,
  felony:        String,
  bankruptcy:    String,
  pets:          String,
  petDesc:       String,
  agree:         Boolean,
  signature:     String,
  applicationId: { type: String, unique: true },
  submittedAt:   { type: Date, default: Date.now },
  status:        { type: String, default: 'Pending', enum: ['Pending', 'Approved', 'Rejected', 'Under Review'] },
  adminNote:     { type: String, default: '' }
});
const Application = mongoose.model('applications', ApplicationSchema);

const PropertySchema = new mongoose.Schema({
  title:         { type: String, required: true },
  location:      String,
  price:         String,
  image:         String,   // ✅ local upload URL or external URL — both work
  bhk:           String,
  furnishing:    String,
  area:          Number,
  description:   String,
  available:     { type: Boolean, default: true },
  availableFrom: String,
  visitDays:     String,
  visitTime:     String,
  createdAt:     { type: Date, default: Date.now }
});
const Property = mongoose.model('Property', PropertySchema);

const BookingSchema = new mongoose.Schema({
  propertyId:    { type: String },
  propertyTitle: { type: String },
  roomId:        { type: Number },
  roomType:      { type: String },
  roomPrice:     { type: Number },
  userId:        { type: String, default: 'guest' },
  userName:      { type: String, default: 'Guest' },
  userEmail:     { type: String, default: '' },
  checkInDate:   { type: String },
  checkOutDate:  { type: String },
  status:        { type: String, default: 'pending', enum: ['pending', 'approved', 'rejected'] },
  requestedAt:   { type: Date, default: Date.now }
});
const Booking = mongoose.model('Booking', BookingSchema);

// ─────────────────────────────────────────
// JWT Middleware
// ─────────────────────────────────────────
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer '))
    return res.status(401).json({ success: false, message: 'No token provided.' });

  const token = authHeader.split(' ')[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

// ─────────────────────────────────────────
// ✅ MULTER — Image Upload Setup
// ─────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename:    (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
    // e.g. 1720000000-987654321.jpg
  }
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  allowed.includes(file.mimetype)
    ? cb(null, true)
    : cb(new Error('Only JPEG, PNG, WEBP, GIF allowed'), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }  // 5 MB
});

// ─────────────────────────────────────────
// Email Setup
// ─────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: 'your-email@gmail.com', pass: 'your-app-password' }
});

const sendApplicationEmail = async (application) => {
  const submittedDate = new Date(application.submittedAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
  try {
    await transporter.sendMail({
      from: '"Luxury Rentals 🏠" <your-email@gmail.com>',
      to: application.email,
      subject: `✅ Application Received — ${application.applicationId}`,
      html: `<p>Dear ${application.firstName}, your application <b>${application.applicationId}</b> has been received. Submitted: ${submittedDate}</p>`
    });
    await transporter.sendMail({
      from: '"Luxury Rentals System" <your-email@gmail.com>',
      to: 'admin@yourdomain.com',
      subject: `🔔 New Application — ${application.applicationId}`,
      html: `<p>New application from ${application.firstName} ${application.lastName} (${application.email})</p>`
    });
    console.log('✅ Emails sent');
  } catch (err) { console.error('❌ Email error:', err.message); }
};

const sendStatusUpdateEmail = async (application) => {
  try {
    await transporter.sendMail({
      from: '"Luxury Rentals 🏠" <your-email@gmail.com>',
      to: application.email,
      subject: `📋 Application Update — ${application.status} | ${application.applicationId}`,
      html: `<p>Dear ${application.firstName}, your application status is now: <b>${application.status}</b></p>`
    });
    console.log(`✅ Status email sent to ${application.email}`);
  } catch (err) { console.error('❌ Status email error:', err.message); }
};

function generateAppId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random    = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RENT-${timestamp}-${random}`;
}

// ═══════════════════════════════════════════
// ✅ IMAGE UPLOAD API
// ═══════════════════════════════════════════

// POST /api/upload  →  Angular FormData field name: "image"
app.post('/api/upload', verifyToken, upload.single('image'), (req, res) => {
  if (!req.file)
    return res.status(400).json({ success: false, message: 'No file uploaded' });

  const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ success: true, imageUrl });
});

// Multer error handler
app.use((err, _req, res, next) => {
  if (err instanceof multer.MulterError || err.message)
    return res.status(400).json({ success: false, message: err.message });
  next(err);
});

// ═══════════════════════════════════════════
// USER AUTH APIs
// ═══════════════════════════════════════════

app.post('/api/auth/register', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body;
    if (!firstName || !email || !password)
      return res.status(400).json({ success: false, message: 'firstName, email અને password જરૂરી છે.' });
    const existing = await User.findOne({ email });
    if (existing)
      return res.status(400).json({ success: false, message: 'આ email already registered છે!' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ firstName, lastName: lastName || '', email, phone: phone || '', password: hashedPassword });
    await user.save();
    res.status(201).json({ success: true, message: 'User registered successfully!', userId: user._id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email અને password જરૂરી છે.' });

    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const token = jwt.sign({ email, name: ADMIN_NAME, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
      return res.json({
        success: true, token,
        user: { _id: null, firstName: ADMIN_NAME, lastName: '', email: ADMIN_EMAIL, role: 'admin' },
        message: 'Admin login successful!'
      });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '8h' });
    res.json({
      success: true, token,
      message: 'Login successful!',
      user: {
        _id: user._id, firstName: user.firstName, lastName: user.lastName,
        email: user.email, phone: user.phone, city: user.city,
        photoUrl: user.photoUrl, role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

// ═══════════════════════════════════════════
// USER PROFILE APIs
// ═══════════════════════════════════════════

app.get('/api/user/profile', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({
      id: user._id, firstName: user.firstName, lastName: user.lastName,
      name: `${user.firstName} ${user.lastName || ''}`.trim(),
      email: user.email, phone: user.phone || '', city: user.city || '',
      photoUrl: user.photoUrl || '', role: user.role
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.put('/api/user/profile', verifyToken, async (req, res) => {
  try {
    const { firstName, lastName, name, email, phone, city, photoUrl } = req.body;
    let fName = firstName;
    let lName = lastName || '';
    if (!fName && name) {
      const parts = name.trim().split(' ');
      fName = parts[0];
      lName = parts.slice(1).join(' ');
    }
    const updated = await User.findByIdAndUpdate(
      req.user.id,
      { firstName: fName, lastName: lName, email, phone, city, photoUrl },
      { new: true, runValidators: true }
    ).select('-password');
    if (!updated) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({
      id: updated._id, firstName: updated.firstName, lastName: updated.lastName,
      name: `${updated.firstName} ${updated.lastName || ''}`.trim(),
      email: updated.email, phone: updated.phone || '', city: updated.city || '',
      photoUrl: updated.photoUrl || '', role: updated.role
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ═══════════════════════════════════════════
// ADMIN AUTH APIs
// ═══════════════════════════════════════════

app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, message: 'Email and password required.' });
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD)
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  const token = jwt.sign({ email, name: ADMIN_NAME, role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
  res.json({ success: true, token, name: ADMIN_NAME, message: 'Login successful!' });
});

// ═══════════════════════════════════════════
// APPLICATION APIs
// ═══════════════════════════════════════════

app.post('/api/apply', async (req, res) => {
  try {
    const applicationId = generateAppId();
    const application   = new Application({ ...req.body, applicationId, submittedAt: new Date() });
    await application.save();
    sendApplicationEmail(application);
    res.status(201).json({ success: true, message: 'Application submitted!', applicationId, id: application._id });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.get('/api/applications/stats', async (req, res) => {
  try {
    const total       = await Application.countDocuments();
    const pending     = await Application.countDocuments({ status: 'Pending' });
    const approved    = await Application.countDocuments({ status: 'Approved' });
    const rejected    = await Application.countDocuments({ status: 'Rejected' });
    const underReview = await Application.countDocuments({ status: 'Under Review' });
    const last7Days   = await Application.countDocuments({ submittedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } });
    res.json({ success: true, stats: { total, pending, approved, rejected, underReview, last7Days } });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

app.get('/api/applications', async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    let query = {};
    if (status && status !== 'All') query.status = status;
    if (search) {
      query.$or = [
        { firstName:     { $regex: search, $options: 'i' } },
        { lastName:      { $regex: search, $options: 'i' } },
        { email:         { $regex: search, $options: 'i' } },
        { applicationId: { $regex: search, $options: 'i' } },
        { city:          { $regex: search, $options: 'i' } }
      ];
    }
    const total = await Application.countDocuments(query);
    const apps  = await Application.find(query)
      .sort({ submittedAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .select('-signature');
    res.json({ success: true, data: apps, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

app.get('/api/applications/:id', async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Not found' });
    res.json({ success: true, data: application });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

app.patch('/api/applications/:id/status', async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const application = await Application.findByIdAndUpdate(
      req.params.id, { status, adminNote }, { new: true }
    );
    if (!application) return res.status(404).json({ message: 'Not found' });
    sendStatusUpdateEmail(application);
    res.json({ success: true, data: application });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

app.delete('/api/applications/:id', async (req, res) => {
  try {
    await Application.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Deleted' });
  } catch (err) { res.status(500).json({ success: false, message: 'Server error' }); }
});

// GET /api/receipt/:id — PDF generation
app.get('/api/receipt/:id', async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Not found' });
    const doc = new PDFDocument({ size: 'A4', margins: { top: 50, bottom: 50, left: 60, right: 60 } });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${application.applicationId}.pdf"`);
    doc.pipe(res);
    const GOLD = '#D4AF37', BLACK = '#0A0A0A', LIGHT = '#B0A090', WHITE = '#FFFFFF';
    const pageW = doc.page.width, pageH = doc.page.height, margin = 60, contentW = pageW - margin * 2;
    doc.rect(0, 0, pageW, 160).fill(BLACK);
    doc.rect(0, 0, pageW, 4).fill(GOLD);
    doc.rect(0, 156, pageW, 1).fill(GOLD);
    doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(28).text('LUXURY RENTAL', margin, 50, { align: 'center' });
    doc.fillColor(WHITE).font('Helvetica').fontSize(11).fillOpacity(0.7).text('Application Receipt', margin, 85, { align: 'center' });
    doc.fillOpacity(1);
    doc.roundedRect(pageW / 2 - 100, 108, 200, 32, 16).fillAndStroke('#1A1A1A', GOLD);
    doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(10).text(application.applicationId, pageW / 2 - 100, 120, { width: 200, align: 'center' });
    let yPos = 180;
    const statusColor = application.status === 'Approved' ? '#22C55E' : application.status === 'Rejected' ? '#EF4444' : GOLD;
    doc.roundedRect(margin, yPos, contentW, 44, 8).fillAndStroke('#111111', statusColor);
    doc.fillColor(statusColor).font('Helvetica-Bold').fontSize(13).text(`Status: ${application.status}`, margin + 20, yPos + 15, { width: contentW - 40 });
    const submittedDate = new Date(application.submittedAt).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });
    doc.fillColor(LIGHT).font('Helvetica').fontSize(9).text(`Submitted: ${submittedDate}`, margin + 20, yPos + 15, { width: contentW - 40, align: 'right' });
    yPos += 64;
    const drawSection = (title, fields) => {
      doc.rect(margin, yPos, contentW, 34).fill('#111111');
      doc.rect(margin, yPos, 4, 34).fill(GOLD);
      doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(11).text(title.toUpperCase(), margin + 16, yPos + 11);
      yPos += 44;
      const colW = (contentW - 20) / 2;
      const keys = Object.keys(fields);
      for (let i = 0; i < keys.length; i += 2) {
        const rowH = 42;
        doc.rect(margin, yPos, contentW, rowH).fill(Math.floor(i / 2) % 2 === 0 ? '#0F0F0F' : '#131313');
        doc.fillColor(LIGHT).font('Helvetica').fontSize(8).text(keys[i], margin + 12, yPos + 8);
        doc.fillColor(WHITE).font('Helvetica-Bold').fontSize(10).text(String(fields[keys[i]] || '—'), margin + 12, yPos + 22, { width: colW - 20 });
        if (keys[i + 1]) {
          doc.rect(margin + colW + 10, yPos, 1, rowH).fill('#2A2A2A');
          doc.fillColor(LIGHT).font('Helvetica').fontSize(8).text(keys[i + 1], margin + colW + 22, yPos + 8);
          doc.fillColor(WHITE).font('Helvetica-Bold').fontSize(10).text(String(fields[keys[i + 1]] || '—'), margin + colW + 22, yPos + 22, { width: colW - 20 });
        }
        yPos += rowH;
      }
      doc.rect(margin, yPos, contentW, 1).fill('#2A2A2A');
      yPos += 16;
    };
    drawSection('Personal Information', { 'First Name': application.firstName, 'Last Name': application.lastName, 'Email': application.email, 'Phone': application.phone });
    drawSection('Address Details', { 'Address': application.address, 'City': application.city, 'State': application.state });
    drawSection('Background Questions', { 'Previously Evicted': application.evicted === 'yes' ? 'Yes' : 'No', 'Felony Conviction': application.felony === 'yes' ? 'Yes' : 'No', 'Has Pets': application.pets === 'yes' ? 'Yes' : 'No', ...(application.pets === 'yes' && { 'Pet Description': application.petDesc }) });
    yPos += 8;
    doc.rect(margin, yPos, contentW, 34).fill('#111111');
    doc.rect(margin, yPos, 4, 34).fill(GOLD);
    doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(11).text('APPLICANT SIGNATURE', margin + 16, yPos + 11);
    yPos += 44;
    const sigBoxH = 110;
    doc.rect(margin, yPos, contentW, sigBoxH).fill('#0D0D0D').stroke('#2A2A2A');
    if (application.signature && application.signature.startsWith('data:image')) {
      const imgBuffer = Buffer.from(application.signature.replace(/^data:image\/\w+;base64,/, ''), 'base64');
      doc.image(imgBuffer, margin + 20, yPos + 10, { width: contentW - 40, height: sigBoxH - 20, fit: [contentW - 40, sigBoxH - 20], align: 'center', valign: 'center' });
    }
    yPos += sigBoxH + 24;
    doc.roundedRect(margin, yPos, contentW, 36, 6).fill(application.agree ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)');
    doc.fillColor(application.agree ? '#22C55E' : '#EF4444').font('Helvetica-Bold').fontSize(10).text(application.agree ? '✓  Agreed to Terms & Conditions' : '✗  Terms not agreed', margin + 16, yPos + 13);
    const footerY = pageH - 60;
    doc.rect(0, footerY - 10, pageW, 1).fill('#2A2A2A');
    doc.rect(0, pageH - 4, pageW, 4).fill(GOLD);
    doc.fillColor(LIGHT).font('Helvetica').fontSize(8).text(`Official Receipt | Application ID: ${application.applicationId}`, margin, footerY + 4, { width: contentW, align: 'center' });
    doc.fillColor('#555').fontSize(7).text('© Luxury Rentals. Auto-generated document.', margin, footerY + 20, { width: contentW, align: 'center' });
    doc.end();
  } catch (err) {
    console.error('PDF error:', err);
    res.status(500).json({ message: 'PDF generation failed' });
  }
});

// ═══════════════════════════════════════════
// PROPERTY APIs
// ═══════════════════════════════════════════

app.get('/api/properties', async (req, res) => {
  try {
    const props = await Property.find().sort({ createdAt: -1 });
    res.json({ success: true, data: props });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.get('/api/properties/:id', async (req, res) => {
  try {
    const prop = await Property.findById(req.params.id);
    if (!prop) return res.status(404).json({ success: false, message: 'Property not found' });
    res.json({ success: true, data: prop });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.post('/api/properties', async (req, res) => {
  try {
    const prop = new Property(req.body);
    await prop.save();
    res.status(201).json({ success: true, data: prop });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.put('/api/properties/:id', async (req, res) => {
  try {
    const prop = await Property.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, data: prop });
  } catch (err) { res.status(500).json({ success: false }); }
});

app.delete('/api/properties/:id', async (req, res) => {
  try {
    // ✅ Old local image file delete karo (jya hoy tyare)
    const existing = await Property.findById(req.params.id);
    if (existing && existing.image && existing.image.includes('/uploads/')) {
      const filename = existing.image.split('/uploads/')[1];
      const filepath = path.join(uploadDir, filename);
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
    }
    await Property.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ success: false }); }
});

// ═══════════════════════════════════════════
// BOOKING APIs
// ═══════════════════════════════════════════

app.post('/api/bookings', async (req, res) => {
  try {
    const booking = new Booking(req.body);
    await booking.save();
    res.status(201).json({ success: true, data: booking, _id: booking._id });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ requestedAt: -1 });
    res.json({ success: true, data: bookings });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.get('/api/bookings/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: booking });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.patch('/api/bookings/:id/status', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndUpdate(
      req.params.id, { status: req.body.status }, { new: true }
    );
    if (!booking) return res.status(404).json({ success: false, message: 'Not found' });
    if (req.body.status === 'approved')
      await Property.findByIdAndUpdate(booking.propertyId, { available: false });
    if (req.body.status === 'rejected')
      await Property.findByIdAndUpdate(booking.propertyId, { available: true });
    res.json({ success: true, data: booking });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

app.delete('/api/bookings/:id', async (req, res) => {
  try {
    await Booking.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Booking deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────
app.listen(5000, () => console.log('🚀 Server running on http://localhost:5000'));