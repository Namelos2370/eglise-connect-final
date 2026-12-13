const mongoose = require('mongoose');

const parishSchema = mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  city: { type: String, default: '' },
  quarter: { type: String, default: '' },
  country: { type: String, default: 'Cameroun' },
  description: { type: String, default: '' },
  logo: { type: String, default: '' },
  // Fiche publique (référencement + information des fidèles)
  coverImage: { type: String, default: '' },
  address: { type: String, default: '' },          // adresse ou repère (« face au marché… »)
  publicPhone: { type: String, default: '' },      // numéro volontairement rendu public par la paroisse
  website: { type: String, default: '' },
  massTimes: [{ _id: false, label: { type: String, default: '' }, day: { type: Number, min: 0, max: 6 }, time: { type: String, default: '' } }], // day : 0 = dimanche
  // Responsables de la paroisse (peuvent la gérer, en plus du super-admin)
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isPilot: { type: Boolean, default: false },
  active: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Parish', parishSchema);
