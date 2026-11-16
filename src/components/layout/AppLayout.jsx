import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { FiGrid, FiSearch, FiCalendar, FiFileText, FiMessageCircle, FiBell, FiLogOut, FiUser, FiUploadCloud } from 'react-icons/fi';
import { MdOutlineFlight } from 'react-icons/md';
import { Avatar, IconButton, Logo, LogoMark } from '../ui';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../api/services';
import { capitalizeName, formatDateTime } from '../../utils/format';

export const NAV = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: <FiGrid />, mobile: true },
  { to: '/doctors', label: 'Find Doctors', short: 'Doctors', icon: <FiSearch />, mobile: true },
  { to: '/appointments', label: 'My Appointments', short: 'Visits', icon: <FiCalendar /> },
  { to: '/reports', label: 'Medical Reports', short: 'Reports', icon: <FiFileText />, mobile: true },
  { to: '/reports/upload', label: 'Upload Reports', short: 'Upload', icon: <FiUploadCloud />, hideInSidebar: false },
  { to: '/travel', label: 'Travel & Visa', short: 'Travel', icon: <MdOutlineFlight />, mobile: true },
  { to: '/care', label: 'Care Coordinator', short: 'Support', icon: <FiMessageCircle />, mobile: true },
];

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const fn = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', fn);
    document.addEventListener('touchstart', fn);
    return () => { document.removeEventListener('mousedown', fn); document.removeEventListener('touchstart', fn); };
  }, [ref, onOutside]);
}

import { patientService } from '../../services/patientService';

function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));

  const loadNotifications = () => {
    patientService.getNotifications({ page: 1, limit: 20 })
      .then((res) => {
        const list = Array.isArray(res) ? res : res?.items || [];
        setItems(list.map((n) => ({
          id: n.id || n.notification_id,
          title: n.title || n.subject || 'Notification',
          body: n.message || n.body || n.content || '',
          read: Boolean(n.is_read || n.read),
          createdAt: n.created_at || n.createdAt || new Date().toISOString(),
        })));
      })
      .catch(() => {});
  };

  // Only fetch notifications when the user clicks/opens the bell dropdown
  const handleToggle = () => {
    const nextState = !open;
    setOpen(nextState);
    if (nextState) {
      loadNotifications();
    }
  };

  const unread = items.filter((n) => !n.read).length;

  const markRead = (id) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    patientService.markNotificationRead(id).catch(() => {});
  };

  const markAllRead = () => {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    patientService.markAllNotificationsRead().catch(() => {});
  };

  return (
    <div className="menu-wrap" ref={ref}>
      <IconButton
        label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        badge={unread > 0}
        onClick={handleToggle}
      >
        <FiBell />
      </IconButton>
      {open && (
        <div className="menu notif-menu">
          <div className="row-between notif-menu__head">
            <span>Notifications</span>
            {unread > 0 && (
              <button
                type="button"
                className="link-btn text-xs"
                onClick={markAllRead}
              >
                Mark all as read
              </button>
            )}
          </div>
          {items.length === 0 && <p className="muted text-sm" style={{ padding: 12 }}>You're all caught up.</p>}
          {items.map((n) => (
            <button key={n.id} className={`notif ${n.read ? '' : 'is-unread'}`} onClick={() => markRead(n.id)}>
              <span className="notif__dot" />
              <span className="grow">
                <strong>{n.title}</strong>
                <span className="notif__body">{n.body}</span>
                <span className="notif__time">{formatDateTime(n.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));

  useEffect(() => {
    // If user's name is not available in state, fetch profile to ensure correct initial & name
    if (!user?.fullName && !user?.full_name) {
      patientService.getProfile()
        .then((res) => {
          if (res) {
            updateUser?.(res);
          }
        })
        .catch(() => {});
    }
  }, [user?.fullName, user?.full_name, updateUser]);

  const rawName =
    user?.fullName ||
    user?.full_name ||
    user?.name ||
    (user?.email ? user.email.split('@')[0] : '');

  const displayName = capitalizeName(rawName) || 'Patient';

  return (
    <div className="menu-wrap" ref={ref}>
      <button className="user-chip" onClick={() => setOpen((o) => !o)} aria-label="Account menu" aria-expanded={open}>
        <Avatar name={displayName} size={38} />
      </button>
      {open && (
        <div className="menu">
          <div className="menu__user">
            <strong>{displayName}</strong>
            <span className="muted text-xs">{user?.email}</span>
          </div>
          <button onClick={() => { setOpen(false); navigate('/dashboard'); }}><FiUser /> My profile</button>
          <button className="is-danger" onClick={async () => { await logout(); navigate('/login', { replace: true }); }}><FiLogOut /> Sign out</button>
        </div>
      )}
    </div>
  );
}

export default function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);
  const isChat = pathname.startsWith('/care');

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  return (
    <div className={`app ${isChat ? 'app--chat' : ''}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="sidebar__brand">
          <span className="sidebar__logo-full"><Logo to="/dashboard" size={32} /></span>
          <span className="sidebar__logo-mark"><LogoMark size={32} /></span>
        </div>
        <nav className="sidebar__nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/reports'} className={({ isActive }) => `sidebar__link ${isActive ? 'is-active' : ''}`} title={n.label}>
              <span className="sidebar__icon">{n.icon}</span>
              <span className="sidebar__label">{n.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="app__main">
        <header className="topbar">
          <div className="topbar__brand"><Logo to="/dashboard" size={28} /></div>
          <div className="grow" />
          <Notifications />
          <UserMenu />
        </header>
        <main className="app__content" ref={mainRef} id="main">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Main navigation">
        {NAV.filter((n) => n.mobile).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/reports'} className={({ isActive }) => `bottom-nav__link ${isActive ? 'is-active' : ''}`}>
            {n.icon}
            <span>{n.short}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
