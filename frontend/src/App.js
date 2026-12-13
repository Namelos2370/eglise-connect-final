import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import { useContext, useState, useEffect } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { 
  FaNewspaper, FaCalendarAlt, FaUsers, FaComments, FaHandHoldingHeart, 
  FaUserCircle, FaEnvelope, FaBell, FaSignInAlt, FaUserPlus, FaPrayingHands, 
  FaYoutube, FaBars, FaTimes, FaShieldAlt, FaStore, FaCaretDown, FaChurch // <--- AJOUT FaCaretDown
} from 'react-icons/fa';

// --- IMPORTS DES PAGES ---
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage'; 
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ProfilePage from './pages/ProfilePage';
import EventsPage from './pages/EventsPage';
import CreateEventPage from './pages/CreateEventPage';
import ChatPage from './pages/ChatPage';
import DonationPage from './pages/DonationPage';
import FeedPage from './pages/FeedPage';
import MembersPage from './pages/MembersPage';
import PublicProfilePage from './pages/PublicProfilePage';
import InboxPage from './pages/InboxPage';
import PrivateChatPage from './pages/PrivateChatPage';
import NotificationsPage from './pages/NotificationsPage';
import PrayerWallPage from './pages/PrayerWallPage';
import SermonsPage from './pages/SermonsPage';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import ParishesPage from './pages/ParishesPage';
import ParishPage from './pages/ParishPage';
import NotFoundPage from './pages/NotFoundPage';
import CookieBanner from './components/CookieBanner';
import OfflineBanner from './components/OfflineBanner';
import SeasonalTheme from './components/SeasonalTheme';
import PushPrompt from './components/PushPrompt';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import FeedbackPage from './pages/FeedbackPage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailsPage from './pages/GroupDetailsPage';
import MarketplacePage from './pages/MarketplacePage';

// --- ADMIN ---
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/Dashboard';
import UsersManager from './pages/admin/UsersManager';
import ContentManager from './pages/admin/ContentManager';
import FinanceManager from './pages/admin/FinanceManager';
import NewsletterManager from './pages/admin/NewsletterManager';
import FeedbackManager from './pages/admin/FeedbackManager';
import ParishesManager from './pages/admin/ParishesManager';
import ModerationQueue from './pages/admin/ModerationQueue';

// --- COMPOSANTS ---
import Footer from './components/Footer';
import Spinner from './components/Spinner';
import FeedbackButton from './components/FeedbackButton'; 
import BottomNav from './components/BottomNav';

import './styles/App.css'; 
import API_URL from './config';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" />;
  return children;
};

const NotificationBadgeLink = () => {
    const { user } = useContext(AuthContext);
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (!user) return;
        const fetchCount = async () => {
            try { const res = await fetch(`${API_URL}/notifications/unread-count`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
            if (res.ok) setCount((await res.json()).count); } catch(e) {}
        };
        fetchCount(); const interval = setInterval(fetchCount, 10000); return () => clearInterval(interval);
    }, [user]);
    if (!user) return null;
    return ( <Link to="/notifications" style={{ position:'relative' }}><FaBell style={{marginRight:5}}/>Alertes {count > 0 && (<span style={{ position:'absolute', top:-5, right:-5, background:'red', color:'white', borderRadius:'50%', width:'18px', height:'18px', fontSize:'0.7em', display:'flex', alignItems:'center', justifyContent:'center' }}>{count}</span>)}</Link> );
};

const NavigationBar = () => {
  const { user } = useContext(AuthContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setMenuOpen(false); }, [location]);

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:10, textDecoration:'none', color:'inherit' }}>
            <img src="/logo.png" alt="Église Connect" width="40" height="40" /> <span>Église Connect</span>
        </Link>
      </div>
      
      {/* Menu Burger pour Mobile (Cache le menu PC) */}
      <div className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? <FaTimes /> : <FaBars />}
      </div>

      <div className={`nav-links ${menuOpen ? 'active' : ''}`} onClick={() => setMenuOpen(false)}>
        
        {/* --- LIENS PRINCIPAUX (Toujours visibles) --- */}
        <Link to="/feed"><FaNewspaper style={{marginRight:5}}/> Fil</Link>
        <Link to="/paroisses"><FaChurch style={{marginRight:5}}/> Paroisses</Link>
        <Link to="/market"><FaStore style={{marginRight:5}}/> Marché</Link>
        <Link to="/events"><FaCalendarAlt style={{marginRight:5}}/> Events</Link>
        <Link to="/prayers"><FaPrayingHands style={{marginRight:5}}/> Prières</Link>
        <Link to="/donations"><FaHandHoldingHeart style={{marginRight:5}}/> Dons</Link>

        {/* --- MENU DÉROULANT "COMMUNAUTÉ" (Regroupe le reste) --- */}
        {user && (
            <div className="nav-dropdown">
                <button className="dropdown-btn">
                    <FaUsers style={{marginRight:5}}/> Communauté <FaCaretDown style={{marginLeft:3, fontSize:'0.8em'}} />
                </button>
                <div className="dropdown-content">
                    <Link to="/groups"><FaUsers style={{marginRight:5}}/> Ministères & Groupes</Link>
                    <Link to="/chat"><FaComments style={{marginRight:5}}/> Chat Global</Link>
                    <Link to="/sermons"><FaYoutube style={{marginRight:5}}/> Médias & Sermons</Link>
                    <Link to="/inbox"><FaEnvelope style={{marginRight:5}}/> Messagerie Privée</Link>
                    <Link to="/members"><FaUsers style={{marginRight:5}}/> Annuaire Membres</Link>
                </div>
            </div>
        )}

        {user ? (
            <>
                {user.role === 'admin' && (
                    <Link to="/admin" style={{ color:'#dc2626', fontWeight:'bold', border:'1px solid #dc2626', borderRadius:'20px', padding:'5px 15px' }}>
                        <FaShieldAlt style={{marginRight:5}}/> Admin
                    </Link>
                )}

                <NotificationBadgeLink />
                <Link to="/profile" className="profile-link"><FaUserCircle style={{marginRight:5}}/> Profil</Link>
            </>
        ) : (
            <>
                <div style={{ width:1, height:25, background:'#ddd', margin:'0 5px' }} className="desktop-only"></div>
                <Link to="/login" style={{ color:'var(--primary)' }}><FaSignInAlt style={{marginRight:5}}/> Connexion</Link>
                <Link to="/signup"><button style={{ padding:'8px 15px', fontSize:'0.85em' }}><FaUserPlus style={{marginRight:5}}/> Rejoindre</button></Link>
            </>
        )}
      </div>
    </nav>
  );
};

const MainLayout = () => {
  const location = useLocation();
  const { user } = useContext(AuthContext);

  // Invitation par QR/lien : une fois inscrit(e)/connecté(e), on rejoint la paroisse visée
  useEffect(() => {
    if (!user) return;
    let slug = null;
    try { slug = localStorage.getItem('ec_pending_parish'); } catch (e) {}
    if (!slug) return;
    try { localStorage.removeItem('ec_pending_parish'); } catch (e) {}
    (async () => {
      try {
        const pr = await fetch(`${API_URL}/parishes/${slug}`);
        if (!pr.ok) return;
        const p = await pr.json();
        const jr = await fetch(`${API_URL}/parishes/${p._id}/join`, { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
        if (jr.ok) { toast.success(`Bienvenue à ${p.name} !`); window.location.href = `/paroisses/${slug}`; }
      } catch (e) {}
    })();
  }, [user]);
    // Lien d'invitation (?ref=<id>) : retenu pour être transmis à l'inscription
    useEffect(() => {
      try {
        const r = new URLSearchParams(window.location.search).get('ref');
        if (r && /^[a-z0-9][a-z0-9_-]{2,39}$/i.test(r)) localStorage.setItem('ec_ref', r.toLowerCase());
      } catch (e) { /* stockage indisponible */ }
    }, []);
  const isAdminRoute = location.pathname.startsWith('/admin');
  // Les pages privées ne doivent jamais être indexées (le meta robots d'une page publique précédente est remplacé).
  useEffect(() => {
    if (/^\/(admin|profile|inbox|notifications|private-chat|create-event|edit-event|user|groups|members|sermons|chat|reset-password|forgot-password)(\/|$)/.test(location.pathname)) {
      let m = document.head.querySelector('meta[name="robots"]');
      if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m); }
      m.setAttribute('content', 'noindex, nofollow');
    }
  }, [location.pathname]);

  return (
    <>
      <SeasonalTheme enabled={!isAdminRoute} />
      {!isAdminRoute && <NavigationBar />}
      
      <div className={isAdminRoute ? '' : 'container'}>
        <Routes>
            <Route path="/" element={<HomePage />} /> 
            <Route path="/feed" element={<FeedPage />} />
            <Route path="/market" element={<MarketplacePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/donations" element={<DonationPage />} />
            <Route path="/prayers" element={<PrayerWallPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/paroisses" element={<ParishesPage />} />
            <Route path="/paroisses/:slug" element={<ParishPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

            <Route path="/sermons" element={<ProtectedRoute><SermonsPage /></ProtectedRoute>} />
            <Route path="/members" element={<ProtectedRoute><MembersPage /></ProtectedRoute>} />
            <Route path="/user/:userId" element={<ProtectedRoute><PublicProfilePage /></ProtectedRoute>} />
            <Route path="/inbox" element={<ProtectedRoute><InboxPage /></ProtectedRoute>} />
            <Route path="/private-chat/:conversationId" element={<ProtectedRoute><PrivateChatPage /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/create-event" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
            <Route path="/edit-event/:id" element={<ProtectedRoute><CreateEventPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            
            <Route path="/groups" element={<ProtectedRoute><GroupsPage /></ProtectedRoute>} />
            <Route path="/groups/:id" element={<ProtectedRoute><GroupDetailsPage /></ProtectedRoute>} />
            
            <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<UsersManager />} />
                <Route path="content" element={<ContentManager />} />
                <Route path="finances" element={<FinanceManager />} />
                <Route path="newsletter" element={<NewsletterManager />} />
                <Route path="feedback" element={<FeedbackManager />} />
                <Route path="parishes" element={<ParishesManager />} />
                <Route path="moderation" element={<ModerationQueue />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      {!isAdminRoute && user && <BottomNav />}
      {!isAdminRoute && <FeedbackButton />}
      {!isAdminRoute && <Footer />}
      <CookieBanner />
      <OfflineBanner />
      {!isAdminRoute && <PushPrompt />}
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastContainer position="top-right" autoClose={3000} />
        <MainLayout />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;