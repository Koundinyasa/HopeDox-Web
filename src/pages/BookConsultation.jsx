import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FiVideo, FiPhone, FiCheckCircle, FiCalendar, FiClock, FiUser, FiFileText } from 'react-icons/fi';
import { MdOutlineGroups } from 'react-icons/md';
import toast from 'react-hot-toast';
import { Alert, Avatar, Button, Card, IconBubble, Input, PageHeader, Select, Stepper, Textarea, Loader } from '../components/ui';
import { Dropzone, FileList, useFileQueue } from '../components/FileUploader';
import { appointmentService, doctorService, reportService } from '../api/services';
import { formatDate } from '../utils/format';
import '../styles/pages/consultation.css';

const STEPS = ['Consultation Type', 'Doctor & Time', 'Attach Reports', 'Confirm Booking'];

const CONSULTATION_TYPES = [
  { id: 1, typeKey: 'video', title: 'Video Consultation', description: 'Speak with a specialist over secure HD video call', icon: <FiVideo /> },
  { id: 2, typeKey: 'in_person', title: 'In-Person Consultation', description: 'Meet with a specialist in hospital clinic', icon: <MdOutlineGroups /> },
  { id: 3, typeKey: 'phone', title: 'Telephonic Consultation', description: 'Direct audio call with medical practitioner', icon: <FiPhone /> },
];

const DEFAULT_SLOTS = [
  { startTime: '09:00:00', endTime: '09:30:00', label: '09:00 AM - 09:30 AM' },
  { startTime: '10:00:00', endTime: '10:30:00', label: '10:00 AM - 10:30 AM' },
  { startTime: '11:00:00', endTime: '11:30:00', label: '11:00 AM - 11:30 AM' },
  { startTime: '14:00:00', endTime: '14:30:00', label: '02:00 PM - 02:30 PM' },
  { startTime: '15:00:00', endTime: '15:30:00', label: '03:00 PM - 03:30 PM' },
  { startTime: '16:00:00', endTime: '16:30:00', label: '04:00 PM - 04:30 PM' },
];

const getTomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export default function BookConsultation() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);

  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState(DEFAULT_SLOTS);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [existingReports, setExistingReports] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const queue = useFileQueue();

  const [form, setForm] = useState({
    consultationTypeId: 1,
    doctorId: params.get('doctorId') || '',
    appointmentDate: getTomorrow(),
    startTime: '10:00:00',
    endTime: '10:30:00',
    hospitalId: 1,
    reason: '',
    selectedReportIds: [],
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Load doctors & existing medical reports strictly once on mount
  const hasLoadedRef = useRef(false);
  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    doctorService
      .getDoctors({ page: 1, limit: 50 })
      .then((res) => {
        const list = res?.items || (Array.isArray(res) ? res : []);
        setDoctors(list);
        if (!form.doctorId && list.length > 0) {
          const firstDocId = list[0].doctor_id || list[0].id;
          set('doctorId', String(firstDocId));
        }
      })
      .catch(() => {});

    reportService
      .getMedicalReports({ page: 1, limit: 20 })
      .then((res) => {
        const list = res?.items || (Array.isArray(res) ? res : []);
        setExistingReports(list);
      })
      .catch(() => {});
  }, []);

  // Check Availability when doctor or date changes
  useEffect(() => {
    if (!form.doctorId || !form.appointmentDate) return;

    setLoadingSlots(true);
    appointmentService
      .checkAvailability({
        doctorId: Number(form.doctorId),
        date: form.appointmentDate,
      })
      .then((res) => {
        const rawSlots = Array.isArray(res) ? res : res?.items || res?.slots || [];
        if (rawSlots.length > 0) {
          const formatted = rawSlots.map((s) => {
            if (typeof s === 'string') {
              const start = s.includes(':') ? (s.length === 5 ? `${s}:00` : s) : '10:00:00';
              return { startTime: start, endTime: start, label: s };
            }
            const start = s.startTime || s.start_time || '10:00:00';
            const end = s.endTime || s.end_time || '10:30:00';
            return {
              startTime: /^\d{2}:\d{2}:\d{2}$/.test(start) ? start : `${start}:00`,
              endTime: /^\d{2}:\d{2}:\d{2}$/.test(end) ? end : `${end}:00`,
              label: `${start.slice(0, 5)} - ${end.slice(0, 5)}`,
            };
          });
          setSlots(formatted);
          if (formatted.length > 0) {
            set('startTime', formatted[0].startTime);
            set('endTime', formatted[0].endTime);
          }
        } else {
          // If availability endpoint returns empty array, provide default slot choices
          setSlots(DEFAULT_SLOTS);
        }
      })
      .catch(() => {
        setSlots(DEFAULT_SLOTS);
      })
      .finally(() => {
        setLoadingSlots(false);
      });
  }, [form.doctorId, form.appointmentDate]);

  const selectedDoctor = useMemo(() => {
    return doctors.find(
      (d) => String(d.doctor_id || d.id || d.doctorId) === String(form.doctorId)
    );
  }, [doctors, form.doctorId]);

  const selectedType = useMemo(() => {
    return (
      CONSULTATION_TYPES.find((t) => t.id === Number(form.consultationTypeId)) ||
      CONSULTATION_TYPES[0]
    );
  }, [form.consultationTypeId]);

  const next = async () => {
    setError('');
    if (step === 1) {
      if (!form.doctorId) return setError('Please choose a doctor for consultation.');
      if (!form.appointmentDate) return setError('Choose an appointment date.');
      if (!form.startTime) return setError('Pick an available time slot.');
      if (!form.reason.trim())
        return setError('Please briefly describe the reason for your consultation.');
    }
    if (step === 2 && queue.files.some((f) => f.status === 'ready' || f.status === 'failed')) {
      const uploaded = await queue.uploadAll();
      const uploadedIds = uploaded.map((r) => r.id || r.report_id);
      set('selectedReportIds', [
        ...new Set([...form.selectedReportIds, ...uploadedIds]),
      ]);
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const confirmBooking = async () => {
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        doctorId: Number(form.doctorId),
        consultationTypeId: Number(form.consultationTypeId) || 1,
        appointmentDate: String(form.appointmentDate),
        startTime: form.startTime || '10:00:00',
        endTime: form.endTime || '10:30:00',
        hospitalId: Number(form.hospitalId) || 1,
        reason: form.reason.trim() || 'Medical Consultation',
      };

      const result = await appointmentService.createAppointment(payload);
      toast.success('Consultation booked successfully!');
      setDone(result || { doctorName: selectedDoctor?.full_name || 'your doctor' });
    } catch (e) {
      const msg = e.message || 'Could not book the appointment. Please check your slot.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleReport = (id) =>
    set(
      'selectedReportIds',
      form.selectedReportIds.includes(id)
        ? form.selectedReportIds.filter((x) => x !== id)
        : [...form.selectedReportIds, id]
    );

  if (done) {
    return (
      <div className="book">
        <Card className="book__done">
          <FiCheckCircle className="register-done__icon" />
          <h1 className="page-title">Appointment Confirmed!</h1>
          <p className="muted">
            Your consultation request has been booked with{' '}
            <strong>
              {selectedDoctor?.full_name || selectedDoctor?.name || 'the doctor'}
            </strong>{' '}
            for <strong>{formatDate(form.appointmentDate)}</strong> at{' '}
            <strong>{form.startTime}</strong>.
          </p>
          <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center', marginTop: 16, gap: 12 }}>
            <Button onClick={() => navigate('/appointments')}>View My Appointments</Button>
            <Button variant="outline" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="book">
      <PageHeader back title="Book a Consultation" />
      <Card className="book__card">
        <Stepper steps={STEPS} current={step} />

        <div className="book__body">
          <Alert onClose={() => setError('')}>{error}</Alert>

          {/* STEP 0: CONSULTATION TYPE */}
          {step === 0 && (
            <section>
              <h2 className="book__h">Choose Consultation Type</h2>
              <div className="type-grid" role="radiogroup">
                {CONSULTATION_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={form.consultationTypeId === t.id}
                    className={`option-card ${
                      form.consultationTypeId === t.id ? 'is-selected' : ''
                    }`}
                    onClick={() => set('consultationTypeId', t.id)}
                  >
                    <IconBubble>{t.icon}</IconBubble>
                    <span>
                      <span className="option-card__title">{t.title}</span>
                      <span className="muted text-sm" style={{ display: 'block' }}>
                        {t.description}
                      </span>
                    </span>
                    <span className="option-card__radio" />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* STEP 1: DETAILS & TIME */}
          {step === 1 && (
            <section className="stack" style={{ gap: 16 }}>
              <h2 className="book__h">Consultation Details</h2>

              <Select
                label="Select Doctor"
                placeholder="Choose a doctor"
                value={form.doctorId}
                onChange={(e) => set('doctorId', e.target.value)}
                options={doctors.map((d) => ({
                  value: String(d.doctor_id || d.id),
                  label: `${d.full_name || d.name || 'Doctor'} — ${
                    d.qualification || d.specialty || 'General Practitioner'
                  }`,
                }))}
              />

              <Input
                label="Appointment Date"
                type="date"
                min={getTomorrow()}
                value={form.appointmentDate}
                onChange={(e) => set('appointmentDate', e.target.value)}
              />

              <div className="field">
                <span className="field__label">Available Time Slots (IST)</span>
                {loadingSlots ? (
                  <Loader label="Checking doctor availability..." />
                ) : slots.length > 0 ? (
                  <div className="slots">
                    {slots.map((s, idx) => {
                      const isSelected = form.startTime === s.startTime;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`slot ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => {
                            set('startTime', s.startTime);
                            set('endTime', s.endTime);
                          }}
                        >
                          {s.label || `${s.startTime.slice(0, 5)} - ${s.endTime.slice(0, 5)}`}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="muted text-sm">
                    No open slots found for this date. Default slots will be assigned.
                  </p>
                )}
              </div>

              <Textarea
                label="Reason for consultation"
                placeholder="Describe your current symptoms, medical history, or what you'd like to consult on..."
                value={form.reason}
                onChange={(e) => set('reason', e.target.value)}
              />
            </section>
          )}

          {/* STEP 2: ATTACH REPORTS */}
          {step === 2 && (
            <section className="stack" style={{ gap: 16 }}>
              <div>
                <h2 className="book__h">Attach Medical Records</h2>
                <p className="muted text-sm">
                  Attach recent lab tests, imaging, or prescriptions to give your doctor the full
                  clinical picture.
                </p>
              </div>

              {existingReports.length > 0 && (
                <div className="existing">
                  {existingReports.map((r) => {
                    const id = r.id || r.report_id;
                    const name = r.report_name || r.name || 'Medical Report';
                    const date = r.report_date || r.date || r.created_at;
                    const isChecked = form.selectedReportIds.includes(id);

                    return (
                      <label
                        key={id}
                        className={`existing__item ${isChecked ? 'is-selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          className="existing__check"
                          checked={isChecked}
                          onChange={() => toggleReport(id)}
                        />
                        <FiFileText className="existing__icon" />
                        <span className="grow">
                          <strong>{name}</strong>
                          <span className="muted text-xs" style={{ display: 'block' }}>
                            {formatDate(date)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              <Dropzone onFiles={queue.add} compact />
              <FileList files={queue.files} onRemove={queue.remove} />
            </section>
          )}

          {/* STEP 3: CONFIRMATION */}
          {step === 3 && (
            <section className="stack" style={{ gap: 16 }}>
              <h2 className="book__h">Confirm Your Appointment Details</h2>
              <div className="summary">
                <div className="summary__row">
                  <IconBubble size={40}>{selectedType.icon}</IconBubble>
                  <div>
                    <span className="muted text-xs">Consultation Type</span>
                    <strong>{selectedType.title}</strong>
                  </div>
                </div>

                <div className="summary__row">
                  {selectedDoctor ? (
                    <Avatar name={selectedDoctor.full_name || selectedDoctor.name} size={40} />
                  ) : (
                    <IconBubble size={40}>
                      <FiUser />
                    </IconBubble>
                  )}
                  <div>
                    <span className="muted text-xs">Doctor</span>
                    <strong>
                      {selectedDoctor?.full_name || selectedDoctor?.name || 'Selected Specialist'}
                    </strong>
                  </div>
                </div>

                <div className="summary__row">
                  <IconBubble size={40}>
                    <FiCalendar />
                  </IconBubble>
                  <div>
                    <span className="muted text-xs">Date</span>
                    <strong>
                      {formatDate(form.appointmentDate, {
                        weekday: 'short',
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </strong>
                  </div>
                </div>

                <div className="summary__row">
                  <IconBubble size={40}>
                    <FiClock />
                  </IconBubble>
                  <div>
                    <span className="muted text-xs">Time (IST)</span>
                    <strong>
                      {form.startTime} - {form.endTime}
                    </strong>
                  </div>
                </div>

                <div className="summary__row">
                  <IconBubble size={40}>
                    <FiFileText />
                  </IconBubble>
                  <div>
                    <span className="muted text-xs">Reports Attached</span>
                    <strong>{form.selectedReportIds.length || 'None'}</strong>
                  </div>
                </div>
              </div>

              <div className="summary__reason">
                <span className="muted text-xs">Reason</span>
                <p>{form.reason || 'Medical Consultation'}</p>
              </div>
            </section>
          )}
        </div>

        <div className="book__foot">
          <Button
            variant="soft"
            size="lg"
            onClick={() => (step === 0 ? navigate(-1) : setStep(step - 1))}
          >
            Back
          </Button>
          {step < 3 ? (
            <Button size="lg" loading={queue.busy} onClick={next}>
              Next
            </Button>
          ) : (
            <Button size="lg" loading={submitting} onClick={confirmBooking}>
              Confirm Booking
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
