import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { seasonPhase, SEASON_TEXT } from '../utils/season';

const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignoré */ } };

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

const SeasonalTheme = ({ enabled = true }) => {
  const phase = seasonPhase();
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const year = new Date().getFullYear() + (new Date().getMonth() === 0 ? -1 : 0);
  const closedKey = `season-banner-${year}-${phase}`;
  const [closed, setClosed] = useState(read(closedKey) === '1');
  const [snow, setSnow] = useState(read('season-sparkles') !== '0');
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
      {snow && !reduce && <Sparkles />}
      {!closed && (
        <div className="season-banner" role="note">
          <span className="season-banner-text"><span aria-hidden="true">{t.icon}</span> {t.text}</span>
          <Link to={t.link} className="season-banner-link">{t.cta}</Link>
          {!reduce && (
            <button type="button" className="season-banner-btn" aria-pressed={snow} title={snow ? 'Couper les étincelles' : 'Activer les étincelles'}
              onClick={() => { const v = !snow; setSnow(v); write('season-sparkles', v ? '1' : '0'); }}>✨</button>
          )}
          <button type="button" className="season-banner-btn" aria-label="Fermer" title="Fermer"
            onClick={() => { setClosed(true); write(closedKey, '1'); }}>×</button>
        </div>
      )}
    </>
  );
};

export default SeasonalTheme;
