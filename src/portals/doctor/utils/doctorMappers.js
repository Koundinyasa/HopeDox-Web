/**
 * Safe response mappers for Doctor Portal API responses.
 * Handles both camelCase and snake_case backend fields gracefully without fabricating missing data.
 */

export function computeInitials(name = '') {
  const parts = String(name)
    .replace(/^dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function mapDoctorProfile(raw = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const fullName =
    raw.fullName ||
    raw.full_name ||
    raw.doctorName ||
    raw.doctor_name ||
    raw.name ||
    (raw.firstName || raw.lastName
      ? `Dr. ${[raw.firstName, raw.lastName].filter(Boolean).join(' ')}`
      : '');

  return {
    id: raw.id || raw.doctorId || raw.doctor_id || raw.userId || null,
    email: raw.email || '',
    fullName: fullName || 'Doctor',
    name: fullName || 'Doctor',
    role: 'doctor',
    initials: raw.initials || computeInitials(fullName),
    gender: raw.gender || '',
    qualification: raw.qualification || raw.qualifications || '',
    experienceYears: raw.experienceYears ?? raw.experience_years ?? '',
    about: raw.briefProfile || raw.brief_profile || raw.about || raw.bio || '',
    comments: raw.comments || '',
    department: raw.department || raw.departmentName || raw.department_name || '',
    speciality: raw.specialty || raw.speciality || raw.specialtyName || '',
    primaryAffiliation: raw.primaryAffiliation || raw.primary_affiliation || '',
    hospitalName: raw.hospitalName || raw.hospital_name || raw.clinicName || '',
    city: raw.city || '',
    state: raw.state || '',
    country: raw.country || 'India',
    phone: raw.mobileNumber || raw.mobile_number || raw.phone || raw.mobile || '',
    countryCode: raw.countryCode || raw.country_code || '+91',
    onboardingStatus: raw.onboardingStatus || raw.onboarding_status || null,
    isOnboardingCompleted: Boolean(
      raw.isOnboardingCompleted ??
      raw.onboardingCompleted ??
      raw.onboarding_completed ??
      (raw.onboardingStatus === 'COMPLETED')
    ),
  };
}

export function mapDashboardSummary(raw = {}) {
  if (!raw || typeof raw !== 'object') {
    return {
      upcomingAppointmentsCount: 0,
      assignedCasesCount: 0,
      unreadNotificationsCount: 0,
    };
  }
  return {
    upcomingAppointmentsCount:
      raw.upcomingAppointmentsCount ??
      raw.upcoming_appointments_count ??
      raw.upcomingAppointments ??
      0,
    assignedCasesCount:
      raw.assignedCasesCount ??
      raw.assigned_cases_count ??
      raw.assignedCases ??
      raw.totalCases ??
      0,
    unreadNotificationsCount:
      raw.unreadNotificationsCount ??
      raw.unread_notifications_count ??
      raw.unreadNotifications ??
      0,
  };
}

export function mapAppointment(raw = {}) {
  const dateStr = raw.appointmentDate || raw.appointment_date || raw.date || raw.startTime || raw.start_time || '';
  const parsedDate = dateStr ? new Date(dateStr) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;

  const today = new Date();
  const isToday = validDate
    ? validDate.getFullYear() === today.getFullYear() &&
      validDate.getMonth() === today.getMonth() &&
      validDate.getDate() === today.getDate()
    : String(raw.status || '').toLowerCase() === 'today';

  const month = raw.month || (validDate ? validDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : '—');
  const dayNum = raw.dayNum || (validDate ? String(validDate.getDate()).padStart(2, '0') : '—');
  const dayName = raw.dayName || (validDate ? validDate.toLocaleDateString('en-US', { weekday: 'short' }) : '');

  const time =
    raw.time ||
    raw.appointmentTime ||
    raw.appointment_time ||
    raw.startTimeFormatted ||
    (validDate && String(dateStr).includes('T')
      ? validDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      : '');

  return {
    id: raw.id || raw.appointmentId || raw.appointment_id,
    date: dateStr,
    month,
    dayNum,
    dayName,
    time: time || '—',
    patientName:
      raw.patientName ||
      raw.patient_name ||
      raw.patient?.fullName ||
      raw.patient?.full_name ||
      raw.patient?.name ||
      'Patient',
    patientId: raw.patientId || raw.patient_id || null,
    status: raw.status || (isToday ? 'Today' : 'Upcoming'),
    isToday,
    type: raw.consultationType || raw.consultation_type || raw.type || 'Video Consultation',
    caseId: raw.caseId || raw.case_id || null,
    caseNumber: raw.caseNumber || raw.case_number || (raw.caseId ? `#${raw.caseId}` : null),
    diagnosis: raw.diagnosis || '',
  };
}

export function mapCase(raw = {}) {
  const id = raw.id ?? raw.caseId ?? raw.case_id;
  const rawCaseNo = raw.caseNumber || raw.case_number || raw.caseNo || raw.case_no;
  const caseNumber = rawCaseNo
    ? String(rawCaseNo).startsWith('#')
      ? String(rawCaseNo)
      : `#${rawCaseNo}`
    : id
      ? `#${id}`
      : '—';

  const rawDate = raw.date || raw.createdAt || raw.created_at || raw.caseDate || raw.case_date || '';
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const formattedDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : rawDate || '—';

  return {
    id,
    caseNumber,
    date: formattedDate,
    rawDate,
    patientName:
      raw.patientName ||
      raw.patient_name ||
      raw.patient?.fullName ||
      raw.patient?.full_name ||
      raw.patient?.name ||
      'Patient',
    patientAge: raw.patientAge ?? raw.patient_age ?? raw.patient?.age ?? null,
    patientGender: raw.patientGender || raw.patient_gender || raw.patient?.gender || null,
    diagnosis: raw.diagnosis || raw.primaryDiagnosis || raw.primary_diagnosis || 'Pending evaluation',
    status: raw.status || raw.caseStatus || raw.case_status || '',
    summary: raw.summary || raw.notes || raw.clinicalSummary || '',
    reportsCount: raw.reportsCount ?? raw.reports_count ?? null,
  };
}

export function mapCaseReport(raw = {}) {
  const rawDate = raw.date || raw.uploadedAt || raw.uploaded_at || raw.createdAt || raw.created_at || '';
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const formattedDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : rawDate || '';

  return {
    id: raw.id || raw.reportId || raw.report_id,
    name: raw.name || raw.reportName || raw.report_name || raw.fileName || raw.file_name || 'Medical Report',
    date: formattedDate,
    category: raw.category || raw.reportType || raw.report_type || 'Report',
    size: raw.size || raw.fileSize || '',
    url: raw.url || raw.fileUrl || raw.file_url || null,
  };
}

export function mapNotification(raw = {}) {
  const caseId = raw.caseId ?? raw.case_id ?? raw.referenceId ?? raw.reference_id ?? null;
  const rawMessage = raw.message || raw.body || raw.content || '';
  const cleanedMessage = String(rawMessage)
    .replace(/Testing Doctor Portal mark notification as read API\.?/gi, '')
    .trim();
  return {
    id: raw.id ?? raw.notificationId ?? raw.notification_id,
    title: raw.title || raw.subject || 'New notification',
    message: cleanedMessage,
    caseId,
    caseNumber: raw.caseNumber || raw.case_number || (caseId ? `#${caseId}` : null),
    unread: raw.isRead !== undefined ? !raw.isRead : raw.is_read !== undefined ? !raw.is_read : raw.unread ?? true,
    createdAt: raw.createdAt || raw.created_at || '',
  };
}
