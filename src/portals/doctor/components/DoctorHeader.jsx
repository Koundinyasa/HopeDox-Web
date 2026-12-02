import { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { FiBell, FiMenu, FiX, FiUser, FiSettings, FiLogOut, FiCalendar, FiFolder, FiGrid } from 'react-icons/fi';
import { Logo } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { computeInitials } from '../utils/doctorMappers';

export default function DoctorHeader({
  notificationCount = 0,
  notifications = [],
  notificationsLoading = false,
  notificationsError = null,
  unreadOnly = false,
  onToggleUnreadOnly,
  onMarkAsRead,
  onViewCaseReports,
  notifPage = 1,
  notifMeta = null,
  onNotifPageChange,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const doctorName = user?.fullName || user?.name || 'Doctor';
  const doctorInitials = user?.initials || computeInitials(doctorName);

  const handleLogout = async () => {
    setDropdownOpen(false);
    setMobileDrawerOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const totalPages = notifMeta?.totalPages || 1;

  return (
    <header className="doctor-header" role="banner">
      <div className="doctor-header__inner">
        {/* Left Side: Logo & Primary Nav */}
        <div className="doctor-header__left">
          <div className="doctor-header__brand">
            <Logo to="/doctor/dashboard" size={30} />
            <span className="doctor-header__portal-tag">for Doctors</span>
          </div>

          <nav className="doctor-nav" aria-label="Doctor navigation">
            <NavLink
              to="/doctor/dashboard"
              className={({ isActive }) => `doctor-nav__link ${isActive ? 'is-active' : ''}`}
            >
              Dashboard
            </NavLink>
            <NavLink
              to="/doctor/appointments"
              className={({ isActive }) => `doctor-nav__link ${isActive ? 'is-active' : ''}`}
            >
              Appointments
            </NavLink>
            <NavLink
              to="/doctor/cases"
              className={({ isActive }) => `doctor-nav__link ${isActive ? 'is-active' : ''}`}
            >
              Cases
            </NavLink>
          </nav>
        </div>

        {/* Right Side: Bell, Profile, Divider, Settings, Avatar */}
        <div className="doctor-header__right">
          {/* Notification Bell & Popover */}
          <div className="doctor-header__bell-wrap" ref={notifRef}>
            <button
              type="button"
              className="doctor-header__bell"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label={`Notifications (${notificationCount} unread)`}
              aria-expanded={notifOpen}
              title={`${notificationCount} unread notifications`}
            >
              <FiBell />
              {notificationCount > 0 && (
                <span className="doctor-header__bell-badge">{notificationCount}</span>
              )}
            </button>

            {notifOpen && (
              <div className="doctor-notif-dropdown" role="region" aria-label="Notifications">
                <div className="doctor-notif-dropdown__head">
                  <span className="doctor-notif-dropdown__title">Notifications</span>
                  {onToggleUnreadOnly && (
                    <button
                      type="button"
                      className="doctor-notif-dropdown__filter"
                      onClick={onToggleUnreadOnly}
                    >
                      {unreadOnly ? 'Showing unread' : 'Unread only'}
                    </button>
                  )}
                </div>

                <div className="doctor-notif-dropdown__list">
                  {notificationsLoading ? (
                    <div className="doctor-empty-state" style={{ padding: 24 }}>
                      Loading notifications…
                    </div>
                  ) : notificationsError ? (
                    <div className="doctor-empty-state" style={{ padding: 20, color: '#9b2c2c' }}>
                      {notificationsError}
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="doctor-empty-state" style={{ padding: 24 }}>
                      {unreadOnly ? 'No unread notifications.' : 'No notifications yet.'}
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className={`doctor-notif-item ${n.unread ? 'is-unread' : ''}`}>
                        <span className="doctor-notif-item__dot" aria-hidden="true" />
                        <div className="doctor-notif-item__body">
                          <div className="doctor-notif-item__title">{n.title}</div>
                          {n.message && (
                            <div className="doctor-notif-item__msg">{n.message}</div>
                          )}
                          <div className="doctor-notif-item__actions">
                            {n.caseId && onViewCaseReports && (
                              <button
                                type="button"
                                className="doctor-notif-item__btn"
                                onClick={() => {
                                  setNotifOpen(false);
                                  onViewCaseReports(n.caseId);
                                }}
                              >
                                View reports
                              </button>
                            )}
                            {n.unread && onMarkAsRead && (
                              <button
                                type="button"
                                className="doctor-notif-item__btn"
                                onClick={() => onMarkAsRead(n.id)}
                              >
                                Mark as read
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {totalPages > 1 && onNotifPageChange && (
                  <div className="doctor-pagination" style={{ padding: '10px 14px', marginTop: 0 }}>
                    <span>Page {notifPage} of {totalPages}</span>
                    <div className="doctor-pagination__controls">
                      <button
                        type="button"
                        className="doctor-pagination__btn"
                        disabled={notifPage <= 1}
                        onClick={() => onNotifPageChange(notifPage - 1)}
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        className="doctor-pagination__btn"
                        disabled={notifPage >= totalPages}
                        onClick={() => onNotifPageChange(notifPage + 1)}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Meta Links */}
          <div className="doctor-header__meta-links">
            <NavLink
              to="/doctor/profile"
              className={({ isActive }) => `doctor-header__meta-link ${isActive ? 'is-active' : ''}`}
            >
              Profile
            </NavLink>
            <span className="doctor-header__separator" aria-hidden="true">|</span>
            <NavLink
              to="/doctor/settings"
              className={({ isActive }) => `doctor-header__meta-link ${isActive ? 'is-active' : ''}`}
            >
              Settings
            </NavLink>
          </div>

          {/* Doctor Avatar Menu */}
          <div className="doctor-header__user-menu" ref={dropdownRef}>
            <button
              type="button"
              className="doctor-header__avatar-btn"
              onClick={() => setDropdownOpen((prev) => !prev)}
              aria-expanded={dropdownOpen}
              aria-label="Doctor profile menu"
              title={doctorName}
            >
              {doctorInitials}
            </button>

            {dropdownOpen && (
              <div className="doctor-dropdown" role="menu">
                <div className="doctor-dropdown__header">
                  <span className="doctor-dropdown__name">{doctorName}</span>
                  <span className="doctor-dropdown__role">Specialist Doctor</span>
                  {user?.email && (
                    <span className="doctor-dropdown__email">{user.email}</span>
                  )}
                </div>

                <Link
                  to="/doctor/profile"
                  className="doctor-dropdown__item"
                  onClick={() => setDropdownOpen(false)}
                  role="menuitem"
                >
                  <FiUser /> Doctor Profile
                </Link>

                <Link
                  to="/doctor/settings"
                  className="doctor-dropdown__item"
                  onClick={() => setDropdownOpen(false)}
                  role="menuitem"
                >
                  <FiSettings /> Availability & Settings
                </Link>

                <button
                  type="button"
                  className="doctor-dropdown__item doctor-dropdown__item--danger"
                  onClick={handleLogout}
                  role="menuitem"
                >
                  <FiLogOut /> Sign Out
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            className="doctor-header__mobile-toggle"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open mobile navigation menu"
          >
            <FiMenu />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="doctor-mobile-drawer" onClick={() => setMobileDrawerOpen(false)}>
          <div className="doctor-mobile-drawer__panel" onClick={(e) => e.stopPropagation()}>
            <div className="doctor-mobile-drawer__head">
              <span className="doctor-dropdown__name">{doctorName}</span>
              <button
                type="button"
                className="doctor-alert__close-btn"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close menu"
              >
                <FiX />
              </button>
            </div>

            <nav className="doctor-mobile-drawer__nav">
              <NavLink
                to="/doctor/dashboard"
                className={({ isActive }) => `doctor-mobile-drawer__link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMobileDrawerOpen(false)}
              >
                <FiGrid /> Dashboard
              </NavLink>
              <NavLink
                to="/doctor/appointments"
                className={({ isActive }) => `doctor-mobile-drawer__link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMobileDrawerOpen(false)}
              >
                <FiCalendar /> Appointments
              </NavLink>
              <NavLink
                to="/doctor/cases"
                className={({ isActive }) => `doctor-mobile-drawer__link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMobileDrawerOpen(false)}
              >
                <FiFolder /> Cases
              </NavLink>
              <NavLink
                to="/doctor/profile"
                className={({ isActive }) => `doctor-mobile-drawer__link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMobileDrawerOpen(false)}
              >
                <FiUser /> Profile
              </NavLink>
              <NavLink
                to="/doctor/settings"
                className={({ isActive }) => `doctor-mobile-drawer__link ${isActive ? 'is-active' : ''}`}
                onClick={() => setMobileDrawerOpen(false)}
              >
                <FiSettings /> Settings
              </NavLink>
            </nav>

            <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                className="doctor-dropdown__item doctor-dropdown__item--danger"
                onClick={handleLogout}
              >
                <FiLogOut /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
