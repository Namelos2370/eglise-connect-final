// Programme les publications hebdomadaires (pensée, question, histoire de foi, vie de l'Église), heure de Douala (UTC+1) :
//   lundi 12h  pensée du jour      mercredi 12h  question du jour
//   vendredi 12h  histoire de foi  samedi 17h  vie de l'Église
//   mur de prières : mardi, jeudi et dimanche à 15h (tous les 2-3 jours)
//   images (verset / à retenir) : lundi 17h, jeudi 17h, samedi 10h
//   quiz biblique : mardi 12h (réponse mercredi 12h15) ; personnage biblique : jeudi 12h ; défi de la semaine : dimanche 10h
// Usage : node scripts/seed-weekly.js [AAAA-MM-JJ d'un lundi]   (défaut : prochain lundi)   — idempotent.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const ScheduledPost = require('../models/ScheduledPost');
const content = require('./content-hebdo.json');
const visuels = require('./content-visuels.json');

const PLAN = [ // [décalage depuis le lundi, heure, minute, créneau]
  [0, 12, 0, 'thought'], [2, 12, 0, 'question'], [4, 12, 0, 'story'], [5, 17, 0, 'church'],
  [1, 15, 0, 'prayerwall'], [3, 15, 0, 'prayerwall'], [6, 15, 0, 'prayerwall'],
  [1, 12, 0, 'quiz'], [2, 12, 15, 'quiz'], [3, 12, 0, 'character'], [6, 10, 0, 'challenge'],
  [0, 17, 0, 'visual'], [3, 17, 0, 'visual'], [5, 10, 0, 'visual'] // images : lundi 17h, jeudi 17h, samedi 10h
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let start;
  if (process.argv[2]) { const [y, m, d] = process.argv[2].split('-').map(Number); start = Date.UTC(y, m - 1, d); }
  else { const n = new Date(Date.now() + 3600e3); const add = ((8 - n.getUTCDay()) % 7) || 7; start = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + add); }
  const weeks = content.thought.length;
  let created = 0;
  for (let w = 0; w < weeks; w++) {
    const seen = {};
    for (const [off, h, mn, slot] of PLAN) {
      const when = new Date(start + (w * 7 + off) * 864e5 + ((h - 1) * 60 + mn) * 60000);
      let text, image;
      if (slot === 'visual') {
        const k = seen.visual = (seen.visual ?? -1) + 1; const v = visuels[(w * 3 + k) % visuels.length]; text = v.caption; image = v.image;
      } else
      if (slot === 'quiz') { // même quiz sur la semaine : question le mardi, réponse le mercredi
        const qa = content.quiz[w % content.quiz.length];
        seen.quiz = (seen.quiz ?? -1) + 1; text = seen.quiz === 0 ? qa.q : qa.a;
      } else {
        const perWeek = PLAN.filter(p => p[3] === slot).length; const k = seen[slot] = (seen[slot] ?? -1) + 1;
        text = content[slot][(w * perWeek + k) % content[slot].length];
      }
      if (await ScheduledPost.findOne({ scheduledFor: when, slot })) continue;
      await ScheduledPost.create({ content: text, slot, scheduledFor: when, image }); created++;
    }
  }
  console.log(`✅ ${created} publication(s) hebdomadaire(s) programmée(s) sur ${weeks} semaine(s), à partir du ${new Date(start).toISOString().slice(0, 10)}`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
