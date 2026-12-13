import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { FaWhatsapp, FaLink, FaShareAlt, FaUserFriends } from 'react-icons/fa';
import API_URL from '../config';

const SITE = 'https://eglise-connect.com';

// Carte « Inviter mes proches » : lien personnel, bouton WhatsApp et compteur de personnes inscrites grâce au membre.
export default function InviteCard({ user, compact = false }) {
  const [count, setCount] = useState(null);
  const [code, setCode] = useState('');
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState('');
  const link = `${SITE}/?ref=${code || user._id}`;
  const first = (user.name || '').split(' ')[0];
  const message = `🙏 Salut ! Je suis sur Église Connect : prières, événements, prédications et paroisses au même endroit. Rejoins-moi gratuitement, c'est ici : ${link}`;

  useEffect(() => {
    let ok = true;
    fetch(`${API_URL}/auth/referrals`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
      .then(r => (r.ok ? r.json() : null)).then(d => { if (ok && d) { setCount(d.count); setCode(d.code || ''); } }).catch(() => {});
    return () => { ok = false; };
  }, []);

  const saveCode = async (value) => {
    const r = await fetch(`${API_URL}/auth/referral-code`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` }, body: JSON.stringify({ code: value }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setCode(d.code || ''); setEdit(false); toast.success(d.code ? 'Code de parrainage mis à jour' : 'Code par défaut rétabli'); } else toast.error(d.message || 'Modification impossible');
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Lien copié !'); } catch (e) { window.prompt('Copiez votre lien :', link); }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Église Connect', text: message }); } catch (e) { /* annulé */ } } else copy();
  };

  return (
    <div className="card" style={{ padding: compact ? 16 : 22, marginBottom: 24, border: '1px solid #f0e2b8', background: 'linear-gradient(135deg,#fffaf0,#fff)' }}>
      <h3 style={{ margin: '0 0 6px', fontSize: '1.1rem' }}><FaUserFriends style={{ color: 'var(--primary)' }} /> Invitez vos proches{first ? `, ${first}` : ''}</h3>
      <p style={{ margin: '0 0 12px', fontSize: '0.9rem', color: 'var(--text-light)' }}>
        Plus nous sommes nombreux, plus la communauté prie ensemble. Envoyez votre lien personnel à votre famille, vos amis et votre paroisse.
        {count !== null && <> <strong style={{ color: 'var(--primary)' }}>{count} personne{count > 1 ? 's' : ''} inscrite{count > 1 ? 's' : ''} grâce à vous.</strong></>}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
          <button type="button" style={{ background: '#25D366', color: '#fff', display: 'inline-flex', alignItems: 'center', gap: 8 }}><FaWhatsapp /> Inviter sur WhatsApp</button>
        </a>
        <button type="button" className="btn-outline" onClick={copy}><FaLink /> Copier mon lien</button>
        {typeof navigator !== 'undefined' && navigator.share && <button type="button" className="btn-outline" onClick={share}><FaShareAlt /> Partager</button>}
      </div>
      <div style={{ marginTop: 12, fontSize: '0.85rem' }}>
        {!edit ? (
          <span>Votre code : <strong>{code || 'par défaut'}</strong>{' '}
            <button type="button" className="btn-outline" style={{ padding: '3px 10px', fontSize: '0.8rem' }} onClick={() => { setDraft(code); setEdit(true); }}>Modifier mon code</button></span>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); saveCode(draft); }} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input aria-label="Code de parrainage" value={draft} maxLength={20} placeholder="ex : gabriel" onChange={(e) => setDraft(e.target.value)} style={{ margin: 0, flex: 1, minWidth: 140 }} />
            <button type="submit">Enregistrer</button>
            <button type="button" className="btn-outline" onClick={() => setEdit(false)}>Annuler</button>
            {code && <button type="button" className="btn-outline" onClick={() => saveCode('')}>Code par défaut</button>}
          </form>
        )}
      </div>
    </div>
  );
}
