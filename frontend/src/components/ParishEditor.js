import { useState } from 'react';
import { toast } from 'react-toastify';
import { FaEdit, FaPlus, FaTrash, FaCamera } from 'react-icons/fa';
import API_URL from '../config';

export const DAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const auth = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

// Formulaire réservé aux responsables de la paroisse : fiche publique visible (et référencée) sur la page de la paroisse.
export default function ParishEditor({ parish, onSaved }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(null);

  const start = () => {
    setF({
      description: parish.description || '', address: parish.address || '', publicPhone: parish.publicPhone || '', website: parish.website || '',
      massTimes: (parish.massTimes || []).map(m => ({ ...m })),
    });
    setOpen(true);
  };
  const setRow = (i, patch) => setF(prev => ({ ...prev, massTimes: prev.massTimes.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const addRow = () => setF(prev => ({ ...prev, massTimes: [...prev.massTimes, { label: 'Messe', day: 0, time: '08:00' }] }));
  const delRow = (i) => setF(prev => ({ ...prev, massTimes: prev.massTimes.filter((_, j) => j !== i) }));

  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await fetch(`${API_URL}/parishes/${parish._id}`, {
        method: 'PUT', headers: { ...auth(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, massTimes: f.massTimes.map(m => ({ ...m, day: Number(m.day) })) }),
      });
      if (r.ok) { toast.success('Fiche de la paroisse enregistrée'); setOpen(false); onSaved && onSaved(); } else toast.error('Enregistrement impossible');
    } catch (err) { toast.error('Serveur injoignable'); }
    setBusy(false);
  };
  const uploadCover = async (file) => {
    if (!file) return;
    const fd = new FormData(); fd.append('cover', file);
    const r = await fetch(`${API_URL}/parishes/${parish._id}/cover`, { method: 'POST', headers: auth(), body: fd });
    if (r.ok) { toast.success('Photo mise à jour'); onSaved && onSaved(); } else toast.error('Échec de l’envoi de la photo');
  };

  if (!open) {
    return (
      <div style={{ textAlign: 'center', margin: '15px 0' }}>
        <button className="btn-outline" onClick={start}><FaEdit /> Modifier la fiche de la paroisse</button>
      </div>
    );
  }
  return (
    <form onSubmit={save} className="card" style={{ padding: 20, marginTop: 15 }}>
      <h3 style={{ marginTop: 0 }}>Fiche de la paroisse</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: 0 }}>Ces informations sont publiques et aident les fidèles (et les moteurs de recherche) à trouver votre paroisse.</p>
      <label className="btn-outline" style={{ cursor: 'pointer', display: 'inline-block', padding: '8px 12px', borderRadius: 5, fontSize: '0.85rem', fontWeight: 'bold', marginBottom: 10 }}>
        <FaCamera /> {parish.coverImage ? 'Changer la photo de la paroisse' : 'Ajouter une photo de la paroisse'}
        <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => uploadCover(e.target.files[0])} />
      </label>
      <textarea aria-label="Présentation" maxLength={500} placeholder="Présentation de la paroisse (histoire, patron, activités…)" value={f.description} onChange={e => setF({ ...f, description: e.target.value })} style={{ minHeight: 90 }} />
      <input aria-label="Adresse ou repère" maxLength={200} placeholder="Adresse ou repère (ex : face au marché de Mvog-Ebanda)" value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input aria-label="Téléphone public" style={{ flex: 1, minWidth: 160 }} maxLength={30} placeholder="Téléphone public (facultatif)" value={f.publicPhone} onChange={e => setF({ ...f, publicPhone: e.target.value })} />
        <input aria-label="Site web" style={{ flex: 1, minWidth: 160 }} maxLength={200} placeholder="Site web (facultatif)" value={f.website} onChange={e => setF({ ...f, website: e.target.value })} />
      </div>
      <h4 style={{ marginBottom: 6 }}>Horaires des messes et célébrations</h4>
      {f.massTimes.map((m, i) => (
        <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select aria-label="Jour" value={m.day} onChange={e => setRow(i, { day: Number(e.target.value) })} style={{ margin: 0 }}>
            {DAYS.map((d, k) => <option key={d} value={k}>{d}</option>)}
          </select>
          <input aria-label="Heure" type="time" value={m.time} onChange={e => setRow(i, { time: e.target.value })} style={{ margin: 0, width: 120 }} />
          <input aria-label="Intitulé" maxLength={60} placeholder="Messe, chapelet…" value={m.label} onChange={e => setRow(i, { label: e.target.value })} style={{ margin: 0, flex: 1, minWidth: 120 }} />
          <button type="button" className="btn-outline" aria-label="Supprimer cet horaire" onClick={() => delRow(i)}><FaTrash /></button>
        </div>
      ))}
      {f.massTimes.length < 14 && <button type="button" className="btn-outline" onClick={addRow}><FaPlus /> Ajouter un horaire</button>}
      <div style={{ display: 'flex', gap: 10, marginTop: 15 }}>
        <button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
        <button type="button" className="btn-outline" onClick={() => setOpen(false)}>Annuler</button>
      </div>
    </form>
  );
}
