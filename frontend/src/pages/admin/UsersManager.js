import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FaTrash, FaSearch } from 'react-icons/fa';
import API_URL from '../../config';

export default function UsersManager() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');

  const fetchUsers = async () => {
    const res = await fetch(`${API_URL}/admin/users`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if(res.ok) setUsers(await res.json());
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (id) => {
    if(!window.confirm("Bannir cet utilisateur et supprimer ses données ?")) return;
    const res = await fetch(`${API_URL}/admin/users/${id}`, {
        method: 'DELETE', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if(res.ok) { toast.success("Utilisateur banni"); fetchUsers(); }
  };

  const filtered = users.filter(u => (u.name || '').toLowerCase().includes(search.toLowerCase()) || (u.email || '').toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="card">
        <style>{`
          .usr-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:20px}
          .usr-head h3{margin:0}
          .usr-search{position:relative;flex:1;min-width:180px;max-width:320px}
          .usr-search input{width:100%;box-sizing:border-box;padding-left:30px}
          .usr-row{display:grid;grid-template-columns:2fr 2.5fr 90px 90px;gap:10px;align-items:center;padding:10px;border-bottom:1px solid #eee}
          .usr-row.th{background:#f9f9f9;font-weight:700;border-bottom:none}
          .usr-name{font-weight:700;word-break:break-word}
          .usr-mail{word-break:break-all;color:#4b5563}
          @media (max-width:820px){
            .usr-row.th{display:none}
            .usr-row{grid-template-columns:1fr auto;grid-template-areas:"name role" "mail mail" "act act";gap:6px 10px;padding:14px 4px}
            .usr-name{grid-area:name}
            .usr-role{grid-area:role;justify-self:end}
            .usr-mail{grid-area:mail;font-size:.9rem}
            .usr-act{grid-area:act}
            .usr-act button{width:100%;padding:10px}
          }
        `}</style>
        <div className="usr-head">
            <h3>Utilisateurs ({users.length})</h3>
            <div className="usr-search"><FaSearch style={{position:'absolute', left:10, top:12, color:'#ccc'}}/><input placeholder="Chercher..." onChange={e=>setSearch(e.target.value)}/></div>
        </div>
        <div className="usr-row th"><div>Nom</div><div>Email</div><div>Rôle</div><div>Actions</div></div>
        {filtered.map(u => (
            <div className="usr-row" key={u._id}>
                <div className="usr-name">{u.name}</div>
                <div className="usr-mail">{u.email || <em style={{color:'#9ca3af'}}>Pas d'email</em>}</div>
                <div className="usr-role"><span style={{background:u.role==='admin'?'#dbeafe':'#f3f4f6', color:u.role==='admin'?'#1e40af':'#374151', padding:'2px 8px', borderRadius:4, fontSize:'0.8em'}}>{u.role}</span></div>
                <div className="usr-act">
                    {u.role !== 'admin' && <button onClick={() => handleDelete(u._id)} style={{background:'#fee2e2', color:'#dc2626', padding:'5px 10px', fontSize:'0.8em'}}>Bannir</button>}
                </div>
            </div>
        ))}
    </div>
  );
}
