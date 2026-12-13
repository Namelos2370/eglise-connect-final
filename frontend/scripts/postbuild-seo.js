// Après « react-scripts build » : donne à chaque page publique son propre HTML (titre, description, canonical,
// aperçus WhatsApp/Facebook, texte lisible sans JavaScript) et régénère sitemap.xml avec les paroisses.
// Vercel sert ces fichiers avant la règle de réécriture vers index.html : les robots voient donc la bonne page,
// puis React prend la main normalement dans le navigateur.
const fs = require('fs');
const path = require('path');

const SITE = 'https://eglise-connect.com';
const API = (process.env.REACT_APP_API_URL || 'https://api.eglise-connect.com').replace(/\/+$/, '');
const BUILD = path.join(__dirname, '..', 'build');
const today = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NAV = [['/', 'Accueil'], ['/feed', 'Fil d’actualité'], ['/paroisses', 'Paroisses'], ['/events', 'Événements'], ['/prayers', 'Mur de prières'], ['/market', 'Marché des services'], ['/about', 'À propos'], ['/signup', 'Rejoindre gratuitement']];

// path, title (sans le suffixe du site), description, h1, texte, priorité du sitemap
const PAGES = [
  { path: '/', title: '', h1: 'Église Connect : la communauté chrétienne en ligne',
    description: 'Église Connect : le réseau chrétien gratuit pour prier ensemble, partager des événements, suivre les prédications et rester connecté à votre paroisse.',
    text: 'Chaque jour, retrouvez un verset le matin et une prière le soir. Priez avec la communauté sur le mur de prières, découvrez les événements de votre paroisse, échangez par messagerie et soutenez les projets de l’Église. Rejoignez gratuitement Église Connect.', priority: '1.0', freq: 'daily' },
  { path: '/feed', title: 'Fil d’actualité',
    description: 'Le fil d’Église Connect : verset du jour, prière du soir, histoires de foi, pensées et vie des paroisses, chaque jour.', h1: 'Fil d’actualité de la communauté',
    text: 'Verset du jour, prière du soir, histoires de foi, pensées et nouvelles des paroisses : le fil de la communauté Église Connect est mis à jour chaque jour.', priority: '0.9', freq: 'daily' },
  { path: '/paroisses', title: 'Paroisses',
    description: 'Découvrez les paroisses du réseau Église Connect et rejoignez la vôtre : annonces, événements et prières.', h1: 'Les paroisses du réseau Église Connect',
    text: 'Trouvez votre paroisse, rejoignez-la et suivez ses annonces, ses événements et ses intentions de prière.', priority: '0.8', freq: 'weekly' },
  { path: '/events', title: 'Événements chrétiens',
    description: 'Agenda des événements chrétiens : cultes, veillées, conférences et rencontres de la communauté Église Connect.', h1: 'Événements de la communauté',
    text: 'Consultez l’agenda des cultes, veillées, conférences et rencontres organisés par les paroisses et les membres d’Église Connect.', priority: '0.8', freq: 'daily' },
  { path: '/prayers', title: 'Mur de prières',
    description: 'Partagez vos intentions de prière et priez pour les autres membres de la communauté Église Connect.', h1: 'Mur de prières',
    text: 'Déposez une intention de prière, soutenez celles des autres et portez ensemble les joies et les peines de la communauté.', priority: '0.8', freq: 'daily' },
  { path: '/market', title: 'Marché des services',
    description: 'Trouvez ou proposez des services entre membres de la communauté chrétienne Église Connect.', h1: 'Marché des services',
    text: 'Le marché des services met en relation les membres d’Église Connect : proposez votre savoir-faire ou trouvez de l’aide près de chez vous.', priority: '0.6', freq: 'weekly' },
  { path: '/donations', title: 'Dons',
    description: 'Soutenez Église Connect et les projets de la communauté par vos dons.', h1: 'Soutenir la communauté',
    text: 'Vos dons permettent de faire vivre la plateforme et les projets de la communauté Église Connect.', priority: '0.5', freq: 'monthly' },
  { path: '/about', title: 'À propos',
    description: 'Découvrez Église Connect : une plateforme chrétienne gratuite pour prier, partager et rester connecté à sa paroisse.', h1: 'À propos d’Église Connect',
    text: 'Église Connect est une plateforme chrétienne gratuite qui rassemble les paroisses et leurs membres autour de la prière, des événements et de la vie communautaire.', priority: '0.6', freq: 'monthly' },
  { path: '/contact', title: 'Contact',
    description: 'Contactez l’équipe d’Église Connect : question, suggestion ou demande de prière.', h1: 'Nous contacter',
    text: 'Une question, une suggestion ou une demande de prière ? Écrivez à l’équipe d’Église Connect.', priority: '0.5', freq: 'monthly' },
  { path: '/signup', title: 'Rejoindre la communauté',
    description: 'Créez gratuitement votre compte Église Connect et rejoignez la communauté chrétienne en ligne.', h1: 'Rejoindre Église Connect',
    text: 'L’inscription est gratuite et prend une minute. Rejoignez votre paroisse, priez avec la communauté et suivez les événements.', priority: '0.7', freq: 'monthly' },
  { path: '/feedback', title: 'Donner mon avis',
    description: 'Donnez votre avis sur Église Connect et aidez-nous à améliorer la plateforme.', h1: 'Donner mon avis',
    text: 'Vos remarques nous aident à améliorer Église Connect.', priority: '0.3', freq: 'yearly' },
  { path: '/privacy', title: 'Politique de confidentialité',
    description: 'Comment Église Connect collecte, utilise et protège vos données personnelles, et comment exercer vos droits.', h1: 'Politique de confidentialité',
    text: 'Découvrez comment vos données personnelles sont collectées, utilisées et protégées, et comment exercer vos droits.', priority: '0.3', freq: 'yearly' },
  { path: '/terms', title: 'Conditions générales d’utilisation',
    description: 'Conditions générales d’utilisation d’Église Connect : règles de la communauté, compte, contenus et responsabilités.', h1: 'Conditions générales d’utilisation',
    text: 'Les règles de la communauté, du compte, des contenus et les responsabilités de chacun.', priority: '0.3', freq: 'yearly' },
];

function render(tpl, page) {
  const full = page.title ? `${page.title} | Église Connect` : 'Église Connect – La communauté chrétienne en ligne';
  const url = `${SITE}${page.path === '/' ? '/' : page.path}`;
  const set = (re, repl) => { tpl = tpl.replace(re, repl); };
  set(/<title>[\s\S]*?<\/title>/, `<title>${esc(full)}</title>`);
  set(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${esc(page.description)}"/>`);
  set(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}"/>`);
  set(/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}"/>`);
  set(/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${esc(full)}"/>`);
  set(/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${esc(page.description)}"/>`);
  set(/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${esc(full)}"/>`);
  set(/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${esc(page.description)}"/>`);
  const links = NAV.map(([p, l]) => `<a href="${p}">${esc(l)}</a>`).join(' · ');
  const body = `<main style="max-width:720px;margin:40px auto;padding:0 16px;font-family:Segoe UI,sans-serif;color:#333"><h1>${esc(page.h1)}</h1><p>${esc(page.text)}</p><nav>${links}</nav></main>`;
  set(/<div id="root"><\/div>/, `<div id="root">${body}</div>`);
  return tpl;
}

function write(rel, html) {
  const dir = rel === '/' ? BUILD : path.join(BUILD, rel);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

async function fetchParishes() {
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    const r = await fetch(`${API}/parishes`, { signal: ctrl.signal });
    clearTimeout(to);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const list = await r.json();
    return Array.isArray(list) ? list.filter(p => p && p.slug && p.name) : [];
  } catch (e) {
    console.warn(`[seo] paroisses non récupérées (${e.message}) : sitemap sans les pages de paroisses.`);
    return [];
  }
}

(async () => {
  const tplPath = path.join(BUILD, 'index.html');
  if (!fs.existsSync(tplPath)) { console.error('[seo] build/index.html introuvable : lancer react-scripts build avant.'); process.exit(1); }
  const tpl = fs.readFileSync(tplPath, 'utf8');
  const parishes = await fetchParishes();

  for (const p of PAGES) write(p.path, render(tpl, p));
  const parishPages = parishes.map(p => {
    const where = [p.quarter, p.city].filter(Boolean).join(', ');
    const desc = (p.description || `Paroisse ${p.name}${where ? ` à ${where}` : ''} sur Église Connect : annonces, événements et prières.`).replace(/\s+/g, ' ').slice(0, 158);
    const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const horaires = (p.massTimes || []).filter(m => m && DAYS[m.day] && m.time).map(m => `${DAYS[m.day]} ${String(m.time).replace(':', 'h')}${m.label ? ` (${m.label})` : ''}`).join(', ');
    return { path: `/paroisses/${p.slug}`, title: p.name, description: desc, h1: p.name,
      text: `${where ? `${p.name}, ${where}. ` : ''}${p.address ? `Adresse : ${p.address}. ` : ''}${horaires ? `Horaires : ${horaires}. ` : ''}Retrouvez les annonces, les événements et les intentions de prière de la paroisse sur Église Connect.`,
      priority: '0.7', freq: 'weekly', lastmod: p.updatedAt ? String(p.updatedAt).slice(0, 10) : today };
  });
  for (const p of parishPages) write(p.path, render(tpl, p));

  const all = [...PAGES, ...parishPages];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    all.map(p => `  <url><loc>${SITE}${p.path === '/' ? '/' : p.path}</loc><lastmod>${p.lastmod || today}</lastmod><changefreq>${p.freq}</changefreq><priority>${p.priority}</priority></url>`).join('\n') + '\n</urlset>\n';
  fs.writeFileSync(path.join(BUILD, 'sitemap.xml'), xml);
  console.log(`[seo] ${all.length} pages pré-rendues (dont ${parishPages.length} paroisse(s)), sitemap.xml régénéré.`);
})();
