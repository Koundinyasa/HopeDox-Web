import { FiBell, FiX } from 'react-icons/fi';

export default function NotificationAlert({ notification, onViewReports, onDismiss }) {
  if (!notification) return null;

  return (
    <div className="doctor-alert" role="alert" aria-live="polite">
      <div className="doctor-alert__left">
        <div className="doctor-alert__icon-badge" aria-hidden="true">
          <FiBell />
          {notification.unread && <span className="doctor-alert__dot" />}
        </div>

        <div className="doctor-alert__content">
          <span className="doctor-alert__title">{notification.title || 'New notification'}</span>
          <span className="doctor-alert__message">{notification.message}</span>
        </div>
      </div>

      <div className="doctor-alert__actions">
        {notification.caseId && (
          <button
            type="button"
            className="doctor-alert__view-btn"
            onClick={() => onViewReports(notification.caseId)}
          >
            View reports
          </button>
        )}
        <button
          type="button"
          className="doctor-alert__close-btn"
          onClick={onDismiss}
          aria-label="Dismiss notification banner"
          title="Dismiss"
        >
          <FiX />
        </button>
      </div>
    </div>
  );
}
