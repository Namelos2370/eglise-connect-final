import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div style={{ margin: '4px auto 18px', padding: '14px 16px', maxWidth: 420, borderRadius: 16, background: 'linear-gradient(135deg, #0b1f4d, #1a4fb8)', color: '#fff', textAlign: 'center' }}>
          <div style={{ fontSize: '0.7em', letterSpacing: 2, opacity: 0.8, textTransform: 'uppercase' }}>Avec le soutien de</div>
          <a href="https://blue-energy-store.vercel.app" target="_blank" rel="noopener noreferrer" style={{ display: 'block', color: '#fff', textDecoration: 'none', fontSize: '1.35em', fontWeight: 800, letterSpacing: 1, margin: '4px 0 2px' }}>⚡ BLUE ENERGY</a>
          <div style={{ fontSize: '0.85em', fontStyle: 'italic', opacity: 0.9 }}>Elevate your standard — streetwear à Yaoundé</div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 10, fontSize: '0.85em', flexWrap: 'wrap' }}>
            <a href="https://blue-energy-store.vercel.app" target="_blank" rel="noopener noreferrer" style={{ color: '#fff', fontWeight: 700 }}>Boutique</a>
            <a href="https://blue-energy-store.vercel.app" target="_blank" rel="noopener noreferrer" style={{ color: '#fff', fontWeight: 700 }}>Boutique</a>
            <a href="https://www.instagram.com/blueenergy237" target="_blank" rel="noopener noreferrer" style={{ color: '#fff' }}>Instagram</a>
            <a href="https://www.tiktok.com/@blueenergy237" target="_blank" rel="noopener noreferrer" style={{ color: '#fff' }}>TikTok</a>
            <a href="https://wa.me/237658980051" target="_blank" rel="noopener noreferrer" style={{ color: '#fff' }}>WhatsApp</a>
          </div>
        </div>
        <p>© {new Date().getFullYear()} <strong>Église Connect</strong>. Tous droits réservés.</p>
        <p style={{ fontSize: '0.9em', color: '#888' }}>Fait avec ❤️ pour la gloire de Dieu.</p>
        <div className="footer-links" style={{ display:'flex', justifyContent:'center', gap:'20px', marginTop:'15px', flexWrap:'wrap' }}>
          <Link to="/about" style={{ textDecoration:'none', color:'var(--primary)' }}>À propos</Link>
          <Link to="/privacy" style={{ textDecoration:'none', color:'var(--primary)' }}>Confidentialité</Link>
          <Link to="/terms" style={{ textDecoration:'none', color:'var(--primary)' }}>CGU</Link>
          <Link to="/contact" style={{ textDecoration:'none', color:'var(--primary)' }}>Contact</Link>
          <Link to="/feedback" style={{ textDecoration:'none', color:'var(--primary)' }}>Donner mon avis</Link> {/* NOUVEAU */}
        </div>
        <p style={{ fontSize:'0.8em', marginTop:'20px', color:'#666' }}>Contact: bureauegliseconnect@gmail.com</p>
      </div>
    </footer>
  );
}