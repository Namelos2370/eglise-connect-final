import { useState } from 'react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';

const KEY = 'ec_cookie_consent';
// Pages publiques où la publicité est autorisée : jamais dans le fil, les messages, les prières, l'admin ni les pages de connexion.
const AD_PAGES = /^\/($|paroisses(\/|$)|about\/?$)/;
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };

// Bandeau de consentement. La mesure d'audience (Vercel Analytics) et la publicité (Google AdSense)
// ne sont personnalisées que si le visiteur accepte.
export default function CookieBanner() {
  const [choice, setChoice] = useState(read());
  const { pathname } = useLocation();
  const adsAllowed = AD_PAGES.test(pathname);

  // Si le visiteur navigue ensuite vers une page privée, les emplacements déjà posés sont masqués.
  useEffect(() => { document.body.classList.toggle('no-ads', !adsAllowed); }, [adsAllowed]);
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} setChoice(v); };

  return (
    <>
      {choice === 'accepted' && <Analytics />}
      {!choice && (
        <div role="dialog" aria-label="Consentement aux cookies" className="cookie-banner">
          <p>
            Nous utilisons un stockage local pour votre connexion et, si vous l'acceptez, une mesure d'audience anonyme et des publicités Google personnalisées (sinon, uniquement des annonces non personnalisées) sur les pages publiques, qui financent le site.{' '}
            <Link to="/privacy">En savoir plus</Link>
          </p>
          <div className="cookie-actions">
            <button type="button" className="cookie-refuse" onClick={() => save('refused')}>Refuser</button>
            <button type="button" onClick={() => save('accepted')}>Accepter</button>
          </div>
        </div>
      )}
    </>
  );
}
