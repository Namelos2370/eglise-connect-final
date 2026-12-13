const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');
const upload = require('../middleware/uploadMiddleware');
const crypto = require('crypto');
const { normalizePhone, phoneEmail } = require('../middleware/phone');
const nodemailer = require('nodemailer');

const CLIENT_URL = process.env.CLIENT_URL || "https://eglise-connect.com";


const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// 1. INSCRIPTION (par email OU par numéro de téléphone)
router.post('/signup', async (req, res) => {
  try {
    const { password, name } = req.body;
    let email = String(req.body.email || '').trim().toLowerCase();
    const rawPhone = String(req.body.phone || '').trim();
    if (!email && !rawPhone) return res.status(400).json({ message: "Indiquez un email ou un numéro de téléphone." });
    if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    if (!name || !String(name).trim()) return res.status(400).json({ message: "Le nom est requis." });

    let phoneKey;
    if (rawPhone) {
      phoneKey = normalizePhone(rawPhone);
      if (!phoneKey) return res.status(400).json({ message: "Numéro de téléphone invalide." });
      if (await User.findOne({ phoneKey })) return res.status(400).json({ message: "Ce numéro de téléphone est déjà utilisé." });
    }
    if (email) {
      if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Email invalide." });
    } else {
      email = phoneEmail(phoneKey); // email technique, jamais affiché
    }
    const existingUser = await User.findOne({ email }).collation({ locale: 'en', strength: 2 });
    if (existingUser) return res.status(400).json({ message: email.endsWith('.local') ? "Ce numéro de téléphone est déjà utilisé." : "Cet email est déjà utilisé." });

    const hashedPassword = await bcrypt.hash(password, 10);
    let referredBy;
    const ref = String(req.body.ref || '').trim().toLowerCase().slice(0, 40);
    if (ref) {
      const sponsor = /^[a-f0-9]{24}$/.test(ref) ? await User.findById(ref).select('_id') : await User.findOne({ referralCode: ref }).select('_id');
      if (sponsor) referredBy = sponsor._id;
    }
    const newUser = new User({ email, password: hashedPassword, name, phone: rawPhone, phoneKey, referredBy });
    await newUser.save();

    const token = jwt.sign({ userId: newUser._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.status(201).json({ userId: newUser._id, token });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 2. CONNEXION (email OU numéro de téléphone)
router.post('/login', async (req, res) => {
  try {
    const password = req.body.password;
    const identifier = String(req.body.identifier || req.body.email || '').trim();
    let user;
    if (identifier.includes('@')) {
      user = await User.findOne({ email: identifier }).collation({ locale: 'en', strength: 2 });
    } else {
      const key = normalizePhone(identifier);
      if (key) user = await User.findOne({ $or: [{ phoneKey: key }, { email: phoneEmail(key) }] });
    }
    if (!user) return res.status(401).json({ message: "Identifiants incorrects." });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ message: "Identifiants incorrects." });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });
    res.status(200).json({ userId: user._id, token });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 2b. MES INVITATIONS : nombre de personnes inscrites grâce à mon lien
router.get('/referrals', auth, async (req, res) => {
  try {
    const count = await User.countDocuments({ referredBy: req.auth.userId });
    const recent = await User.find({ referredBy: req.auth.userId }).sort({ createdAt: -1 }).limit(5).select('name photo createdAt');
    const me = await User.findById(req.auth.userId).select('referralCode');
    res.json({ count, recent, code: (me && me.referralCode) || '' });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 2c. CHANGER MON CODE DE PARRAINAGE (à tout moment ; vide = revenir au code par défaut)
const RESERVED_CODES = ['admin', 'administrateur', 'eglise', 'egliseconnect', 'support', 'equipe', 'verset', 'priere', 'sagesse', 'moderateur'];
router.put('/referral-code', auth, async (req, res) => {
  try {
    const code = String(req.body.code || '').trim().toLowerCase();
    if (!code) { await User.updateOne({ _id: req.auth.userId }, { $unset: { referralCode: 1 } }); return res.json({ code: '' }); }
    if (!/^[a-z0-9][a-z0-9_-]{2,19}$/.test(code)) return res.status(400).json({ message: "Le code doit faire 3 à 20 caractères : lettres, chiffres, tiret ou underscore." });
    if (/^[a-f0-9]{24}$/.test(code) || RESERVED_CODES.includes(code)) return res.status(400).json({ message: "Ce code n'est pas disponible." });
    if (await User.exists({ referralCode: code, _id: { $ne: req.auth.userId } })) return res.status(409).json({ message: "Ce code est déjà pris, choisissez-en un autre." });
    await User.updateOne({ _id: req.auth.userId }, { $set: { referralCode: code } });
    res.json({ code });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 3. MON PROFIL
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.userId).select('-password -resetPasswordToken -resetPasswordExpires');
    if (!user) return res.status(404).json({ message: "Non trouvé" });
    const isManager = !!(await require('../models/Parish').exists({ admins: user._id }));
    res.status(200).json({ ...user.toObject(), isManager });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 4. UPLOAD PHOTO DE PROFIL (Cloudinary)
router.post('/upload-photo', auth, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Fichier requis" });
    
    const imageUrl = req.file.path; // URL Cloudinary directe
    
    const user = await User.findById(req.auth.userId);
    user.photo = imageUrl;
    await user.save();

    res.status(200).json({ message: "Avatar mis à jour !", photo: imageUrl });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 5. UPLOAD PHOTO DE COUVERTURE (Cloudinary)
router.post('/upload-cover', auth, upload.single('cover'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Fichier requis" });
    
    const imageUrl = req.file.path; // URL Cloudinary directe
    
    const user = await User.findById(req.auth.userId);
    user.coverPhoto = imageUrl;
    await user.save();

    res.status(200).json({ message: "Bannière mise à jour !", coverPhoto: imageUrl });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 6. METTRE À JOUR LE PROFIL
router.put('/update', auth, async (req, res) => {
  try {
    const { name, bio, city, phone, isPublic, showContact, preferences } = req.body;
    const updateData = { name, bio, city, phone, isPublic, showContact, preferences };
    if (typeof phone === 'string') {
      if (phone.trim() === '') { updateData.phoneKey = null; }
      else {
        const key = normalizePhone(phone);
        if (!key) return res.status(400).json({ message: "Numéro de téléphone invalide." });
        const other = await User.findOne({ phoneKey: key, _id: { $ne: req.auth.userId } });
        if (other) return res.status(400).json({ message: "Ce numéro de téléphone est déjà utilisé." });
        updateData.phoneKey = key;
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.auth.userId,
      { $set: updateData }, 
      { new: true }
    ).select('-password -resetPasswordToken -resetPasswordExpires');

    res.status(200).json(updatedUser);
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 7. MOT DE PASSE OUBLIÉ (Envoi Email)
router.post('/forgot-password', async (req, res) => {
  try {
    if (!String(req.body.email || '').includes('@')) return res.status(200).json({ message: "Pour un compte créé avec un numéro de téléphone, contactez l'administration pour réinitialiser votre mot de passe." });
    const user = await User.findOne({ email: String(req.body.email || '').trim() }).collation({ locale: 'en', strength: 2 });
    // Réponse identique que l'email existe ou non (évite l'énumération des comptes)
    if (!user) return res.status(200).json({ message: "Si cet email existe, un lien vient d'être envoyé." });

    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; 
    await user.save();

    // Lien pointant vers VOTRE SITE HOSTINGER
    const resetUrl = `${CLIENT_URL}/reset-password/${resetToken}`;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: '🔒 Réinitialisation de mot de passe - Église Connect',
      text: `Vous avez demandé à réinitialiser votre mot de passe.\n\nCliquez ici : ${resetUrl}\n\nSi ce n'est pas vous, ignorez cet email.`
    };

    await transporter.sendMail(mailOptions);
    res.status(200).json({ message: "Si cet email existe, un lien vient d'être envoyé." });
  } catch (error) { 
    console.error(error);
    res.status(500).json({ error: "Erreur lors de l'envoi de l'email" }); 
  }
});

// 8. RÉINITIALISER LE MOT DE PASSE
router.post('/reset-password/:token', async (req, res) => {
  try {
    if (typeof req.body.password !== 'string' || req.body.password.length < 8) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) return res.status(400).json({ message: "Lien invalide ou expiré" });

    const hashedPassword = await bcrypt.hash(req.body.password, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({ message: "Mot de passe changé !" });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// 9. SUPPRIMER COMPTE
router.delete('/delete', auth, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.auth.userId);
    res.status(200).json({ message: "Compte supprimé définitivement." });
  } catch (error) { res.status(500).json({ error: error.message }); }
});

// ==================================================================
// 🛠️ GESTION DES RÔLES (réservé aux admins connectés)
// ==================================================================
router.get('/admin/users', auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select('name email role');
    res.status(200).json(users);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/promote-admin', auth, adminOnly, async (req, res) => {
  try {
    const { email, userId } = req.body;
    const filter = userId ? { _id: userId } : { email: String(email || '').trim().toLowerCase() };
    const user = await User.findOneAndUpdate(filter, { role: 'admin' }, { new: true }).select('name email role');
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });
    res.status(200).json({ message: `${user.email} est maintenant administrateur.`, user });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;