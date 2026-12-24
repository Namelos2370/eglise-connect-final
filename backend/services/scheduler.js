// Publie automatiquement les publications programmées (ScheduledPost) et envoie la notification push.
// Vérifie toutes les minutes. Désactivable avec SCHEDULER_ENABLED=false.
const ScheduledPost = require('../models/ScheduledPost');
const Post = require('../models/Post');
const User = require('../models/User');
const Media = require('../models/Media');
const API_URL = (process.env.PUBLIC_API_URL || 'https://api.eglise-connect.com').replace(/\/$/, '');
const { broadcastPush } = require('../middleware/push');

const MAX_LATE_MS = 3 * 60 * 60 * 1000; // au-delà de 3 h de retard (serveur éteint), on ne publie plus : "missed"
let running = false;

// Comptes éditoriaux (créés par scripts/create-editorial-accounts.js) : un auteur par créneau pour varier les publications.
// Surchargeables avec SCHEDULER_AUTHOR_EMAIL_MORNING / _EVENING ; à défaut, retombe sur SCHEDULER_AUTHOR_EMAIL puis sur le 1er admin.
const EDITORIAL_EMAILS = {
  morning: 'verset@eglise-connect.com', evening: 'priere@eglise-connect.com',
  thought: 'sagesse@eglise-connect.com', story: 'sagesse@eglise-connect.com',
  question: 'equipe@eglise-connect.com', church: 'equipe@eglise-connect.com', prayerwall: 'equipe@eglise-connect.com',
  quiz: 'equipe@eglise-connect.com', character: 'sagesse@eglise-connect.com', challenge: 'equipe@eglise-connect.com', visual: 'verset@eglise-connect.com'
};

async function resolveAuthor(slot) {
  const candidates = [];
  if (EDITORIAL_EMAILS[slot]) {
    candidates.push(process.env[`SCHEDULER_AUTHOR_EMAIL_${slot.toUpperCase()}`] || EDITORIAL_EMAILS[slot]);
  }
  candidates.push(process.env.SCHEDULER_AUTHOR_EMAIL);
  for (const email of candidates) {
    if (!email) continue;
    const u = await User.findOne({ email: email.toLowerCase() });
    if (u) return u;
  }
  return User.findOne({ role: 'admin' }).sort({ createdAt: 1 });
}

const TITLES = { morning: '🌅 Verset du jour', evening: '🌙 Prière du soir', thought: '💡 Pensée du jour', question: '💬 Question du jour', story: '📖 Histoire de foi', church: '⛪ Vie de l’Église', prayerwall: '🙏 Mur de prières', quiz: '🧩 Quiz biblique', character: '🌟 Personnage biblique', challenge: '🎯 Défi de la semaine', visual: '🖼️ Image du jour', custom: 'Église Connect' };

async function publish(sp) {
  try {
    if (Date.now() - sp.scheduledFor.getTime() > MAX_LATE_MS) {
      sp.status = 'missed'; await sp.save(); return;
    }
    const author = await resolveAuthor(sp.slot);
    if (!author) throw new Error('Aucun compte admin trouvé');
    // Compte admin : publié directement (pas de modération)
    const post = await Post.create({ content: sp.content, author: author._id, parish: sp.parish || undefined, status: 'approved', image: sp.image ? `${API_URL}/uploads/daily/img/${sp.image}` : undefined });
    if (sp.video) {
      try {
        await Media.create({ title: sp.videoTitle || TITLES[sp.slot] || 'Vidéo du jour', description: sp.content.split('\n').slice(0, 4).join(' ').replace(/\s+/g, ' ').slice(0, 300), category: sp.videoCategory || 'Autre', fileUrl: `${API_URL}/uploads/daily/${sp.video}`, fileType: 'video', author: author._id, status: 'approved' });
      } catch (e) { console.error('Scheduler vidéo:', e.message); }
    }
    sp.postId = post._id; sp.publishedAt = new Date(); sp.status = 'published';
    await sp.save();
    if (sp.notify) {
      try {
        sp.notifiedCount = await broadcastPush({
          title: TITLES[sp.slot] || TITLES.custom,
          body: sp.content.replace(/\s+/g, ' ').slice(0, 120),
          url: '/feed',
          tag: `daily-${sp._id}`
        });
        await sp.save();
      } catch (e) { console.error('Scheduler push:', e.message); }
    }
    console.log(`📣 Publication programmée envoyée (${sp.slot}) — ${sp.notifiedCount} notification(s)`);
  } catch (e) {
    sp.status = 'failed'; sp.error = e.message; await sp.save().catch(() => {});
    console.error('Scheduler:', e.message);
  }
}

async function tick() {
  if (running) return;
  running = true;
  try {
    for (;;) {
      // Réservation atomique : une publication ne part jamais deux fois
      const sp = await ScheduledPost.findOneAndUpdate(
        { status: 'pending', scheduledFor: { $lte: new Date() } },
        { status: 'publishing' }, { sort: { scheduledFor: 1 }, new: true }
      );
      if (!sp) break;
      await publish(sp);
    }
  } catch (e) { console.error('Scheduler tick:', e.message); }
  finally { running = false; }
}

function start() {
  // Reprise après un redémarrage brutal pendant une publication
  ScheduledPost.updateMany({ status: 'publishing' }, { status: 'pending' }).catch(() => {});
  setInterval(tick, 60 * 1000);
  setTimeout(tick, 5000);
  console.log('⏰ Planificateur de publications actif (vérification chaque minute)');
}

module.exports = { start, tick };
