// Programme les publications du fichier content-14j.json : 8h00 (matin) et 18h30 (soir), heure de Douala (UTC+1).
// Usage : node scripts/seed-schedule.js [AAAA-MM-JJ]   (date du premier jour ; par défaut : demain)
// Sans danger à relancer : les créneaux déjà programmés ne sont pas dupliqués.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const ScheduledPost = require('../models/ScheduledPost');
const days = require('./content-14j.json');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let start;
  if (process.argv[2]) { const [y, m, d] = process.argv[2].split('-').map(Number); start = Date.UTC(y, m - 1, d); }
  else { const n = new Date(Date.now() + 3600e3); start = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + 1); }
  let created = 0;
  for (let i = 0; i < days.length; i++) {
    const day = start + i * 864e5;
    for (const [slot, h, mn] of [['morning', 8, 0], ['evening', 18, 30]]) {
      const when = new Date(day + ((h - 1) * 60 + mn) * 60000); // heure locale = UTC+1
      if (await ScheduledPost.exists({ scheduledFor: when, slot })) continue;
      await ScheduledPost.create({ content: days[i][slot], slot, scheduledFor: when }); created++;
    }
  }
  console.log(`✅ ${created} publication(s) programmée(s) à partir du ${new Date(start).toISOString().slice(0, 10)}`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
