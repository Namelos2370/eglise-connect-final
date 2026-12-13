import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { seasonPhase, SEASON_TEXT } from '../utils/season';


// Étincelles dorées et bleutées qui tombent doucement (discret, léger, coupé si l'utilisateur préfère moins d'animations).
function Sparkles() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const ctx = cv.getContext('2d');
    let w = 0, h = 0, raf = 0, last = 0;
    const resize = () => { w = cv.width = window.innerWidth; h = cv.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const n = Math.max(14, Math.min(34, Math.round(window.innerWidth / 30)));
    const flakes = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h, r: 2.2 + Math.random() * 3.4,
      vy: 16 + Math.random() * 26, vx: -6 + Math.random() * 12, ph: Math.random() * 6.28,
      a: 0.5 + Math.random() * 0.4, star: i % 3 === 0, rot: Math.random() * 6.28, vr: -0.8 + Math.random() * 1.6,
    }));
    // Étoile dorée à 4 branches ou flocon bleu glacé à 6 branches : lisibles sur fond clair comme sur fond sombre.
    const drawStar = (f) => {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = `rgba(223,169,46,${f.a})`;
      const R = f.r * 1.9, r = f.r * 0.45; ctx.beginPath();
      for (let k = 0; k < 8; k++) { const rad = k % 2 ? r : R, ang = (k * Math.PI) / 4; ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); }
      ctx.closePath(); ctx.fill(); ctx.restore();
    };
    const drawFlake = (f) => {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.strokeStyle = `rgba(110,165,225,${f.a})`; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      const R = f.r * 1.7; ctx.beginPath();
      for (let k = 0; k < 3; k++) { const ang = (k * Math.PI) / 3; ctx.moveTo(Math.cos(ang) * -R, Math.sin(ang) * -R); ctx.lineTo(Math.cos(ang) * R, Math.sin(ang) * R); }
      ctx.stroke(); ctx.restore();
    };
    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * dt; f.x += (f.vx + Math.sin(t / 1400 + f.ph) * 10) * dt;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        if (f.x > w + 6) f.x = -6; else if (f.x < -6) f.x = w + 6;
        f.rot += f.vr * dt;
        if (f.star) drawStar(f); else drawFlake(f);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 900 }} />;
}

// Bonnets de Noël posés sur chaque photo de profil (rond) du site : une seule couche fixe, repositionnée en continu.
const HAT = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 90"><path d="M12 66 C14 30 40 6 78 10 C70 22 74 40 90 66 Z" fill="#d7263d"/>' +
  '<path d="M30 40 C40 22 56 14 74 14 C70 24 72 32 76 40 C62 34 44 34 30 40Z" fill="#b01a2e" opacity=".55"/>' +
  '<rect x="6" y="58" width="90" height="22" rx="11" fill="#fff"/><circle cx="80" cy="12" r="9.5" fill="#fff"/></svg>');
const FALLBACK = '.fallback-avatar, .user-avatar-fallback, .profile-avatar-fallback';

function isAvatar(el) {
  if (el.closest('.season-banner, [data-no-hat]')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 22 || r.width > 240 || Math.abs(r.width - r.height) > 4) return false;
  if (el.tagName === 'IMG') {
    const alt = (el.getAttribute('alt') || '').toLowerCase(), src = el.getAttribute('src') || '';
    if (alt.includes('logo') || /logo/i.test(src)) return false;
    const br = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const pct = (el.style.borderRadius || '').includes('%') ? parseFloat(el.style.borderRadius) : (br / r.width) * 100;
    return pct >= 40;
  }
  return true;
}

// Chaque bonnet est inséré à côté de sa photo, dans le même conteneur : il défile donc nativement avec elle, sans décalage.
function ChristmasHats() {
  useEffect(() => {
    const hats = new Map(); // photo -> bonnet
    const place = (el, hat) => {
      let c = hat.parentElement;
      const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const w = Math.max(18, r.width * 0.66);
      hat.style.width = `${w}px`;
      hat.style.left = `${r.left - cr.left + c.scrollLeft - c.clientLeft + r.width * 0.30}px`;
      hat.style.top = `${r.top - cr.top + c.scrollTop - c.clientTop - w * 0.52}px`;
    };
    const container = (el) => {
      let c = el.parentElement;
      for (let k = 0; k < 2 && c && c !== document.body; k++) {
        const o = getComputedStyle(c).overflow;
        if (o === 'visible' || o === '') return c;
        c = c.parentElement;
      }
      return c || document.body;
    };
    const scan = () => {
      if (document.hidden) return;
      for (const [el, hat] of hats) {
        if (!el.isConnected || !isAvatar(el)) { hat.remove(); hats.delete(el); }
        else if (hat.parentElement) place(el, hat);
      }
      document.querySelectorAll('img, ' + FALLBACK).forEach((el) => {
        if (hats.has(el) || !isAvatar(el)) return;
        const c = container(el);
        if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
        const hat = document.createElement('img');
        hat.src = HAT; hat.alt = ''; hat.setAttribute('aria-hidden', 'true'); hat.setAttribute('data-no-hat', '');
        hat.style.cssText = 'position:absolute;display:block;max-width:none;height:auto;pointer-events:none;z-index:2;transform:rotate(14deg);';
        c.appendChild(hat); hats.set(el, hat); place(el, hat);
      });
    };
    scan();
    const id = setInterval(scan, 350);
    window.addEventListener('resize', scan);
    return () => { clearInterval(id); window.removeEventListener('resize', scan); hats.forEach((h) => h.remove()); hats.clear(); };
  }, []);
  return null;
}

const SeasonalTheme = ({ enabled = true }) => {
  const phase = seasonPhase();
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const active = enabled && !!phase;

  useEffect(() => {
    if (!active) return undefined;
    document.body.classList.add('theme-noel');
    return () => document.body.classList.remove('theme-noel');
  }, [active]);

  if (!active) return null;
  const t = SEASON_TEXT[phase];
  return (
    <>
      {!reduce && <Sparkles />}
      <ChristmasHats />
      {(
        <div className="season-banner" role="note">
          <span className="season-banner-text"><span aria-hidden="true">{t.icon}</span> {t.text}</span>
          <Link to={t.link} className="season-banner-link">{t.cta}</Link>
        </div>
      )}
    </>
  );
};

export default SeasonalTheme;
