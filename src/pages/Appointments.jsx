import { useEffect, useMemo, useRef, useState } from 'react';
import { FiCalendar, FiVideo, FiPhone, FiMapPin, FiPlus, FiClock, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { Avatar, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Skeleton, Tabs, Tag, Textarea } from '../components/ui';
import { appointmentService } from '../api/services';
import { formatDate, formatTime } from '../utils/format';
import '../styles/pages/appointments.css';

const TYPE = {
  1: { icon: <FiVideo />, label: 'Video Consultation' },
  2: { icon: <FiMapPin />, label: 'In-person Consultation' },
  3: { icon: <FiPhone />, label: 'Phone Consultation' },
  video: { icon: <FiVideo />, label: 'Video Consultation' },
  phone: { icon: <FiPhone />, label: 'Phone Consultation' },
  in_person: { icon: <FiMapPin />, label: 'In-person Consultation' },
};

const TONE = {
  Confirmed: 'green',
  CONFIRMED: 'green',
  Requested: 'orange',
  REQUESTED: 'orange',
  PENDING: 'orange',
  Scheduled: 'green',
  SCHEDULED: 'green',
  Completed: 'grey',
  COMPLETED: 'grey',
  Cancelled: 'red',
  CANCELLED: 'red',
};

const getTomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('upcoming');

  // Cancel Modal State
  const [cancellingAppt, setCancellingAppt] = useState(null);
  const [cancelReason, setCancelReason] = useState('Patient request');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  // Reschedule Modal State
  const [reschedulingAppt, setReschedulingAppt] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(getTomorrow());
  const [rescheduleTime, setRescheduleTime] = useState('11:00:00');
  const [submittingReschedule, setSubmittingReschedule] = useState(false);

  // Fetch Appointments
  const loadAppointments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await appointmentService.getAppointments({ page: 1, limit: 20 });
      const list = Array.isArray(res) ? res : res?.items || [];
      setAppointments(list);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const hasLoadedRef = useRef(false);

  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    loadAppointments();
  }, []);

  // Filter Upcoming vs Past
  const filteredList = useMemo(() => {
    return appointments.filter((a) => {
      const status = String(a.status || 'SCHEDULED').toUpperCase();
      const isPast = ['COMPLETED', 'CANCELLED'].includes(status);
      return tab === 'upcoming' ? !isPast : isPast;
    });
  }, [appointments, tab]);

  // Handle Cancel
  const handleCancelSubmit = async (e) => {
    e?.preventDefault();
    if (!cancellingAppt) return;
    setSubmittingCancel(true);
    try {
      const id = cancellingAppt.id || cancellingAppt.appointment_id;
      await appointmentService.cancelAppointment(id, { reason: cancelReason });
      toast.success('Appointment cancelled successfully');
      setCancellingAppt(null);
      // Update local state
      setAppointments((cur) =>
        cur.map((x) =>
          (x.id || x.appointment_id) === id ? { ...x, status: 'CANCELLED' } : x
        )
      );
    } catch (err) {
      toast.error(err.message || 'Failed to cancel appointment');
    } finally {
      setSubmittingCancel(false);
    }
  };

  // Handle Reschedule
  const handleRescheduleSubmit = async (e) => {
    e?.preventDefault();
    if (!reschedulingAppt) return;
    setSubmittingReschedule(true);
    try {
      const id = reschedulingAppt.id || reschedulingAppt.appointment_id;
      const formattedTime = /^\d{2}:\d{2}:\d{2}$/.test(rescheduleTime)
        ? rescheduleTime
        : `${rescheduleTime}:00`;

      // End time 30 mins later
      const [h, m] = formattedTime.split(':').map(Number);
      const endM = (m + 30) % 60;
      const endH = endM < m ? (h + 1) % 24 : h;
      const formattedEndTime = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}:00`;

      await appointmentService.rescheduleAppointment(id, {
        newDate: rescheduleDate,
        newStartTime: formattedTime,
        newEndTime: formattedEndTime,
      });

      toast.success('Appointment rescheduled successfully');
      setReschedulingAppt(null);
      loadAppointments();
    } catch (err) {
      toast.error(err.message || 'Failed to reschedule appointment');
    } finally {
      setSubmittingReschedule(false);
    }
  };

  return (
    <div>
      <PageHeader
        back="/dashboard"
        title="My Appointments"
        subtitle="Manage your consultations with HopeDox doctors and specialists."
        actions={
          <Button as="link" to="/consultations/new" icon={<FiPlus />}>
            Book Consultation
          </Button>
        }
      />

      <Tabs
        tabs={[
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'past', label: 'Past & Cancelled' },
        ]}
        value={tab}
        onChange={setTab}
      />

      <div className="appts">
        {error ? (
          <ErrorState error={error} onRetry={loadAppointments} />
        ) : loading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} h={110} r={18} />)
        ) : filteredList.length === 0 ? (
          <EmptyState
            icon={<FiCalendar />}
            title={tab === 'upcoming' ? 'No upcoming appointments' : 'No past appointments'}
            text={
              tab === 'upcoming'
                ? 'You do not have any scheduled consultations at the moment.'
                : 'No completed or cancelled consultations found in your history.'
            }
            action={
              tab === 'upcoming' && (
                <Button as="link" to="/consultations/new">
                  Book a Consultation
                </Button>
              )
            }
          />
        ) : (
          filteredList.map((a) => {
            const id = a.id || a.appointment_id;
            const doctorName =
              a.doctorName || a.doctor_name || a.doctor?.full_name || 'Dr. Specialist';
            const specialty =
              a.specialty || a.doctor?.specialty || a.doctor?.qualification || 'General Practice';
            const dateStr = a.appointmentDate || a.appointment_date || a.dateTime || new Date().toISOString();
            const timeStr = a.startTime || a.start_time || a.timeSlot || '10:00:00';
            const statusStr = String(a.status || 'SCHEDULED');
            const typeKey = a.consultationTypeId || a.type || 1;
            const typeInfo = TYPE[typeKey] || TYPE[1];
            const isCancellable = !['CANCELLED', 'COMPLETED'].includes(statusStr.toUpperCase());

            return (
              <Card key={id} className="appt">
                <div className="appt__date">
                  <span className="appt__day">{formatDate(dateStr, { day: '2-digit' })}</span>
                  <span className="appt__mon">{formatDate(dateStr, { month: 'short' })}</span>
                </div>
                <Avatar name={doctorName} size={48} />
                <div className="grow">
                  <strong>{doctorName}</strong>
                  <p className="muted text-sm">{specialty}</p>
                  <p className="appt__meta">
                    {typeInfo.icon} {typeInfo.label} · {timeStr.slice(0, 5)} IST
                  </p>
                  {a.reason && (
                    <p className="text-xs muted" style={{ marginTop: 4 }}>
                      Reason: {a.reason}
                    </p>
                  )}
                </div>
                <div className="appt__side">
                  <Tag tone={TONE[statusStr] || 'grey'}>{statusStr}</Tag>
                  {isCancellable && (
                    <div className="row" style={{ gap: 8 }}>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setReschedulingAppt(a);
                          setRescheduleDate(dateStr.slice(0, 10));
                          setRescheduleTime(timeStr);
                        }}
                      >
                        Reschedule
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCancellingAppt(a);
                          setCancelReason('Patient request');
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={!!cancellingAppt}
        onClose={() => setCancellingAppt(null)}
        title="Cancel Appointment"
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setCancellingAppt(null)}>
              Keep Appointment
            </Button>
            <Button variant="danger" loading={submittingCancel} onClick={handleCancelSubmit}>
              Confirm Cancellation
            </Button>
          </>
        }
      >
        <div className="stack" style={{ gap: 12 }}>
          <p className="text-sm">
            Are you sure you want to cancel your consultation with{' '}
            <strong>
              {cancellingAppt?.doctorName ||
                cancellingAppt?.doctor_name ||
                cancellingAppt?.doctor?.full_name ||
                'your doctor'}
            </strong>
            ?
          </p>
          <Textarea
            label="Reason for cancellation"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={!!reschedulingAppt}
        onClose={() => setReschedulingAppt(null)}
        title="Reschedule Appointment"
        size="sm"
        footer={
          <>
            <Button variant="soft" onClick={() => setReschedulingAppt(null)}>
              Close
            </Button>
            <Button loading={submittingReschedule} onClick={handleRescheduleSubmit}>
              Confirm Reschedule
            </Button>
          </>
        }
      >
        <div className="stack" style={{ gap: 14 }}>
          <p className="text-sm">
            Choose a new date and time for your consultation with{' '}
            <strong>
              {reschedulingAppt?.doctorName ||
                reschedulingAppt?.doctor_name ||
                reschedulingAppt?.doctor?.full_name ||
                'your doctor'}
            </strong>
            .
          </p>
          <Input
            label="New Appointment Date"
            type="date"
            min={getTomorrow()}
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />
          <div className="field">
            <span className="field__label">New Start Time (IST)</span>
            <select
              className="input"
              value={rescheduleTime}
              onChange={(e) => setRescheduleTime(e.target.value)}
            >
              <option value="09:00:00">09:00 AM</option>
              <option value="10:00:00">10:00 AM</option>
              <option value="11:00:00">11:00 AM</option>
              <option value="14:00:00">02:00 PM</option>
              <option value="15:00:00">03:00 PM</option>
              <option value="16:00:00">04:00 PM</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
