import * as db from './mockData';

const wait = (ms = 450) => new Promise((r) => setTimeout(r, ms));
const clone = (v) => JSON.parse(JSON.stringify(v));
let idSeq = 100;
const nextId = (p) => `${p}${++idSeq}`;

const state = {
  doctors: clone(db.doctors),
  reports: clone(db.reports),
  appointments: clone(db.appointments),
  messages: clone(db.messages),
  notifications: clone(db.notifications),
};

const session = (user) => ({ accessToken: 'mock-access-token', refreshToken: 'mock-refresh-token', user });

export const mockApi = {
  async login({ email, password }) {
    await wait();
    if (!email || !password) throw new Error('Please enter your email and password');
    return session({ ...db.mockUser, email });
  },
  async register(payload) {
    await wait(700);
    return session({ ...db.mockUser, fullName: payload.fullName, email: payload.email, mobile: payload.mobile, country: payload.country });
  },
  async social(provider) {
    await wait(600);
    return session({ ...db.mockUser, provider });
  },
  async me() { await wait(200); return db.mockUser; },
  async forgotPassword() { await wait(); return { sent: true }; },

  async dashboard() {
    await wait();
    return {
      carePlan: db.carePlan,
      upcomingAppointments: state.appointments.filter((a) => a.status === 'Confirmed'),
      recentReports: state.reports.slice(0, 3),
      coordinator: db.coordinator,
      unreadMessages: 1,
    };
  },
  async carePlan() { await wait(); return db.carePlan; },

  async masters() {
    await wait(200);
    return { countries: db.countries, specialties: db.specialties, cities: db.cities, hospitals: db.hospitals, languages: db.languages };
  },

  async searchDoctors({ q = '', specialty, city, hospital, language, page = 1, pageSize = 6 } = {}) {
    await wait();
    const term = q.trim().toLowerCase();
    let items = state.doctors.filter((d) =>
      (!term || [d.name, d.specialty, d.specialtyGroup, d.hospital, d.city].some((x) => x.toLowerCase().includes(term))) &&
      (!specialty || d.specialtyGroup === specialty) &&
      (!city || d.city === city) &&
      (!hospital || d.hospital === hospital) &&
      (!language || d.languages.includes(language)));
    const total = items.length;
    items = items.slice((page - 1) * pageSize, page * pageSize);
    return { items: clone(items), total, page, pageSize };
  },
  async doctor(id) {
    await wait(300);
    const d = state.doctors.find((x) => x.id === id);
    if (!d) throw new Error('Doctor not found');
    return clone(d);
  },
  async toggleFavorite(id, value) {
    await wait(250);
    const d = state.doctors.find((x) => x.id === id);
    if (d) d.isFavorite = value;
    return { isFavorite: value };
  },
  async slots() {
    await wait(300);
    return ['10:00 AM', '11:30 AM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM'];
  },

  async consultationTypes() { await wait(150); return db.consultationTypes; },
  async createConsultation(payload) {
    await wait(800);
    const doc = state.doctors.find((d) => d.id === payload.doctorId);
    const appt = {
      id: nextId('a'),
      doctorId: payload.doctorId,
      doctorName: doc?.name || 'Assigned by coordinator',
      specialty: doc?.specialty || '',
      hospital: doc ? `${doc.hospital}, ${doc.city}` : '',
      type: payload.type,
      dateTime: payload.preferredDate ? `${payload.preferredDate}T10:00:00+05:30` : new Date().toISOString(),
      timeSlot: payload.timeSlot,
      status: 'Requested',
    };
    state.appointments.unshift(appt);
    return appt;
  },
  async myConsultations() { await wait(); return clone(state.appointments); },

  async reports({ category } = {}) {
    await wait();
    return clone(category && category !== 'all' ? state.reports.filter((r) => r.category === category) : state.reports);
  },
  async uploadReport(file, meta, onProgress) {
    for (let p = 10; p <= 100; p += 15) { await wait(120); onProgress?.(Math.min(p, 100)); }
    const ext = (file.name.split('.').pop() || '').toUpperCase();
    const report = {
      id: nextId('r'),
      name: meta?.name || file.name.replace(/\.[^.]+$/, ''),
      category: meta?.category || (['JPG', 'JPEG', 'PNG', 'DCM'].includes(ext) ? 'imaging' : 'lab'),
      date: new Date().toISOString().slice(0, 10),
      fileType: ext === 'JPEG' ? 'JPG' : ext,
      sizeBytes: file.size,
      url: '#',
    };
    state.reports.unshift(report);
    return report;
  },
  async deleteReport(id) {
    await wait(300);
    state.reports = state.reports.filter((r) => r.id !== id);
    return true;
  },

  async travelServices() { await wait(200); return db.travelServices; },
  async travelRequest(payload) { await wait(700); return { id: nextId('t'), ...payload, status: 'Submitted' }; },

  async coordinator() { await wait(200); return db.coordinator; },
  async messages() { await wait(250); return clone(state.messages); },
  async sendMessage({ text }) {
    await wait(300);
    const msg = { id: nextId('m'), from: 'patient', text, sentAt: new Date().toISOString(), status: 'sent' };
    state.messages.push(msg);
    setTimeout(() => {
      state.messages.push({ id: nextId('m'), from: 'coordinator', text: 'Thanks, John — noted. I will get back to you shortly.', sentAt: new Date().toISOString() });
    }, 2500);
    return msg;
  },

  async notifications() { await wait(200); return clone(state.notifications); },
  async markNotificationRead(id) {
    const n = state.notifications.find((x) => x.id === id);
    if (n) n.read = true;
    return true;
  },
};
