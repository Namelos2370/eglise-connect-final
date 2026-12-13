import { useEffect } from 'react';

const SITE = 'https://eglise-connect.com';
const DEFAULT_DESC = "Église Connect : le réseau chrétien gratuit pour prier ensemble, partager des événements, suivre les prédications et rester connecté à votre paroisse.";
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;

function upsert(selector, tag, attrs, valueAttr, value) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute(valueAttr, value);
}
const metaName = (name, value) => upsert(`meta[name="${name}"]`, 'meta', { name }, 'content', value);
const metaProp = (prop, value) => upsert(`meta[property="${prop}"]`, 'meta', { property: prop }, 'content', value);
const canonical = (href) => upsert('link[rel="canonical"]', 'link', { rel: 'canonical' }, 'href', href);

function setJsonLd(data) {
  let el = document.head.querySelector('script[data-seo="page"]');
  if (!data) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.setAttribute('data-seo', 'page'); document.head.appendChild(el); }
  el.textContent = JSON.stringify(data);
}

// Met à jour titre, description, canonical, aperçus sociaux et données structurées pour chaque page.
//  jsonLd : objet schema.org propre à la page (ex. une paroisse) ; le fil d'Ariane est ajouté automatiquement.
export default function Seo({ title, description = DEFAULT_DESC, path = '', noindex = false, image, type = 'website', jsonLd }) {
  useEffect(() => {
    const full = title ? `${title} | Église Connect` : 'Église Connect – La communauté chrétienne en ligne';
    const url = `${SITE}${path}`;
    const img = image || DEFAULT_IMAGE;
    document.title = full;
    metaName('description', description);
    metaProp('og:title', full);
    metaProp('og:description', description);
    metaProp('og:url', url);
    metaProp('og:type', type);
    metaProp('og:image', img);
    metaName('twitter:title', full);
    metaName('twitter:description', description);
    metaName('twitter:image', img);
    canonical(url);
    metaName('robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1');
    const graph = [];
    if (!noindex && path && path !== '/' && title) {
      graph.push({ '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Accueil', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: title, item: url },
      ] });
    }
    if (jsonLd && !noindex) graph.push(jsonLd);
    setJsonLd(graph.length ? { '@context': 'https://schema.org', '@graph': graph } : null);
    return () => setJsonLd(null);
  }, [title, description, path, noindex, image, type, jsonLd]);
  return null;
}
