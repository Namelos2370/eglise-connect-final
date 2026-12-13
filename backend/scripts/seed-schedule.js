// Programme les publications du fichier content-14j.json : 8h00 (matin) et 18h30 (soir), heure de Douala (UTC+1).
// Les jours de Noël / fin d'année (content-noel.json : 20 déc. → 1er janv.) remplacent le contenu classique à leur date.
// Usage : node scripts/seed-schedule.js [AAAA-MM-JJ]   (date du premier jour ; par défaut : demain)
// Sans danger à relancer : les créneaux déjà programmés ne sont pas dupliqués, et les publications encore
// « pending » sont mises à jour (texte et vidéo) si le contenu a changé.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const ScheduledPost = require('../models/ScheduledPost');
const days = require('./content-14j.json');
const noelList = require('./content-noel.json');
const fs = require('fs');
const path = require('path');

const NOEL = Object.fromEntries(noelList.map(n => [n.date, n]));
const DAILY_DIR = path.join(__dirname, '..', 'uploads', 'daily');
const lastNoel = noelList.map(n => n.date).sort().pop();
const cleanHead = (txt) => txt.split('\n')[0].replace(/^[^\p{L}]+/u, '').trim();

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let start;
  if (process.argv[2]) { const [y, m, d] = process.argv[2].split('-').map(Number); start = Date.UTC(y, m - 1, d); }
  else { const n = new Date(Date.now() + 3600e3); start = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1); }
  // On couvre au moins les 14 jours classiques, et on prolonge jusqu'à la dernière date de Noël si besoin.
  const noelSpan = Math.floor((Date.parse(lastNoel + 'T00:00:00Z') - start) / 864e5) + 1;
  const nDays = Math.max(days.length, noelSpan);
  let created = 0, updated = 0;
  for (let i = 0; i < nDays; i++) {
    const day = start + i * 864e5;
    const dateStr = new Date(day).toISOString().slice(0, 10);
    const noel = NOEL[dateStr];
    const c = i % days.length; // au-delà de 14 jours sans date spéciale, on reprend le contenu classique
    for (const [slot, h, mn] of [['morning', 8, 0], ['evening', 18, 30]]) {
      const when = new Date(day + ((h - 1) * 60 + mn) * 60000); // heure locale = UTC+1
      const content = noel ? noel[slot] : days[c][slot];
      const k = slot === 'morning' ? 'm' : 'e';
      // Vidéo : n<MMJJ><m|e>.mp4 pour les jours spéciaux, sinon m00.mp4 = verset du jour 1, e00.mp4 = prière du soir 1…
      const vf = noel ? `n${dateStr.slice(5).replace('-', '')}${k}.mp4` : `${k}${String(c).padStart(2, '0')}.mp4`;
      const hasVideo = fs.existsSync(path.join(DAILY_DIR, vf));
      const title = noel
        ? `${cleanHead(content)} — ${dateStr.slice(8)}/${dateStr.slice(5, 7)}`
        : (slot === 'morning' ? `Verset du jour — jour ${c + 1}` : `Prière du soir — jour ${c + 1}`);
      const vid = hasVideo ? { video: vf, videoTitle: title, videoCategory: slot === 'morning' ? 'Enseignement' : 'Autre' } : {};
      const existing = await ScheduledPost.findOne({ scheduledFor: when, slot });
      if (existing) {
        if (existing.status !== 'pending') continue;
        let changed = false;
        if (existing.content !== content) { existing.content = content; changed = true; }
        if (hasVideo && existing.video !== vf) { Object.assign(existing, vid); changed = true; }
        if (changed) { await existing.save(); updated++; }
        continue;
      }
      await ScheduledPost.create({ content, slot, scheduledFor: when, ...vid }); created++;
    }
  }
  console.log(`✅ ${created} publication(s) programmée(s), ${updated} mise(s) à jour (texte/vidéo), à partir du ${new Date(start).toISOString().slice(0, 10)}`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
