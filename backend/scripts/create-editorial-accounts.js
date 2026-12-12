// Crée les comptes éditoriaux qui publient les contenus programmés (4 comptes) :
//   « Sagesse & Foi » (sagesse@) : pensées + histoires de foi ; « Équipe Église Connect » (equipe@) : questions + vie de l'Église
// Les 2 premiers :
//   « Verset du jour »  → publications de 8h      (verset@eglise-connect.com)
//   « Prière du soir »  → publications de 18h30   (priere@eglise-connect.com)
// Ce sont des comptes d'équipe (pas de fausses personnes). Mot de passe aléatoire non conservé : on ne s'y connecte pas.
// Usage : node scripts/create-editorial-accounts.js   (idempotent)
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');

const ACCOUNTS = [
  { email: 'verset@eglise-connect.com', name: 'Verset du jour', bio: 'Chaque matin à 8h, une parole de la Bible pour bien commencer la journée. 🌅' },
  { email: 'sagesse@eglise-connect.com', name: 'Sagesse & Foi', bio: 'Pensées du jour et histoires de foi pour nourrir ton chemin. 💡📖' },
  { email: 'equipe@eglise-connect.com', name: 'Équipe Église Connect', bio: 'Les nouvelles de la communauté et vos questions du jour. ⛪' },
  { email: 'priere@eglise-connect.com', name: 'Prière du soir', bio: 'Chaque soir à 18h30, une prière pour confier sa journée à Dieu. 🌙' },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const a of ACCOUNTS) {
    const existing = await User.findOne({ email: a.email });
    if (existing) { console.log(`↺ ${a.name} existe déjà`); continue; }
    const password = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    await User.create({ email: a.email, password, name: a.name, bio: a.bio, isPublic: true, showContact: false, role: 'user' });
    console.log(`✅ compte créé : ${a.name}`);
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
