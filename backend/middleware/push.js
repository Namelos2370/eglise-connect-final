const webpush = require('web-push');
const PushSubscription = require('../models/PushSubscription');

const enabled = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (enabled) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:contact@eglise-connect.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
} else {
  console.warn('ℹ️  Notifications push désactivées (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY absentes). Lancez : node scripts/setup-push.js');
}

// Envoie une notification push à tous les appareils d'un utilisateur. Ne bloque jamais l'appelant.
async function sendPush(userId, payload) {
  if (!enabled) return;
  try {
    const subs = await PushSubscription.find({ user: userId });
    const body = JSON.stringify(payload);
    await Promise.all(subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, body);
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await PushSubscription.deleteOne({ _id: s._id });
      }
    }));
  } catch (e) { console.error('Erreur push:', e.message); }
}

// Envoie une notification à TOUS les appareils inscrits (publications programmées).
// Les utilisateurs qui ont désactivé les notifications dans leurs préférences sont exclus. Retourne le nombre d'envois réussis.
async function broadcastPush(payload) {
  if (!enabled) return 0;
  const User = require('../models/User');
  const optedOut = await User.find({ 'preferences.notifications': false }).distinct('_id');
  const subs = await PushSubscription.find(optedOut.length ? { user: { $nin: optedOut } } : {});
  const body = JSON.stringify(payload);
  let sent = 0;
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(subs.slice(i, i + 50).map(async (s) => {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, body); sent++; }
      catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await PushSubscription.deleteOne({ _id: s._id }); }
    }));
  }
  return sent;
}

module.exports = { sendPush, broadcastPush, enabled };
