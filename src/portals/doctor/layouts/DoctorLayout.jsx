import { useState, useEffect, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import toast from 'react-hot-toast';
import DoctorHeader from '../components/DoctorHeader';
import CaseReportsModal from '../components/CaseReportsModal';
import { doctorNotificationService } from '../services/doctorNotificationService';
import { mapNotification } from '../utils/doctorMappers';
import '../styles/doctorDashboard.css';

export default function DoctorLayout() {
  const [notifications, setNotifications] = useState([]);
  const [notifMeta, setNotifMeta] = useState(null);
  const [notifPage, setNotifPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(null);
  const [dashboardUnreadCount, setDashboardUnreadCount] = useState(null);
  const [activeCaseModal, setActiveCaseModal] = useState(null);

  const loadNotifications = useCallback(async (page = notifPage, onlyUnread = unreadOnly) => {
    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      const { items, meta } = await doctorNotificationService.getNotifications({
        pageNumber: page,
        pageSize: 10,
        unreadOnly: onlyUnread,
      });
      setNotifications(items.map(mapNotification));
      setNotifMeta(meta);
    } catch (err) {
      setNotificationsError(err.message || 'Unable to load notifications.');
    } finally {
      setNotificationsLoading(false);
    }
  }, [notifPage, unreadOnly]);

  useEffect(() => {
    loadNotifications(notifPage, unreadOnly);
  }, [notifPage, unreadOnly, loadNotifications]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await doctorNotificationService.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((n) => (String(n.id) === String(notificationId) ? { ...n, unread: false } : n))
      );
      setDashboardUnreadCount((prev) => (typeof prev === 'number' && prev > 0 ? prev - 1 : prev));
      toast.success('Notification marked as read');
    } catch (err) {
      toast.error(err.message || 'Failed to mark notification as read.');
    }
  };

  const handleOpenCaseByIdOrObj = (caseOrId) => {
    if (!caseOrId) return;
    if (typeof caseOrId === 'object') {
      setActiveCaseModal(caseOrId);
    } else {
      setActiveCaseModal({ id: caseOrId, caseNumber: `#${caseOrId}` });
    }
  };

  const unreadCount =
    typeof dashboardUnreadCount === 'number'
      ? dashboardUnreadCount
      : notifications.filter((n) => n.unread).length;

  return (
    <div className="doctor-layout">
      <DoctorHeader
        notificationCount={unreadCount}
        notifications={notifications}
        notificationsLoading={notificationsLoading}
        notificationsError={notificationsError}
        unreadOnly={unreadOnly}
        onToggleUnreadOnly={() => {
          setNotifPage(1);
          setUnreadOnly((prev) => !prev);
        }}
        onMarkAsRead={handleMarkAsRead}
        onViewCaseReports={handleOpenCaseByIdOrObj}
        notifPage={notifPage}
        notifMeta={notifMeta}
        onNotifPageChange={setNotifPage}
      />

      <Outlet
        context={{
          notifications,
          notificationsLoading,
          notificationsError,
          markNotificationRead: handleMarkAsRead,
          refreshNotifications: () => loadNotifications(notifPage, unreadOnly),
          setDashboardUnreadCount,
          openCaseModal: handleOpenCaseByIdOrObj,
        }}
      />

      {activeCaseModal && (
        <CaseReportsModal
          caseData={activeCaseModal}
          onClose={() => setActiveCaseModal(null)}
        />
      )}
    </div>
  );
}
