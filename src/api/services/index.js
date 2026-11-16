import { authService } from '../../services/authService';
import { patientService } from '../../services/patientService';
import { doctorService } from '../../services/doctorService';
import { appointmentService } from '../../services/appointmentService';
import { reportService } from '../../services/reportService';
import { travelService } from '../../services/travelService';
import { caseService } from '../../services/caseService';

export {
  authService,
  patientService,
  doctorService,
  appointmentService,
  appointmentService as consultationService,
  reportService,
  travelService,
  caseService,
  caseService as careService,
};

export const notificationService = {
  list: (params) => patientService.getNotifications(params),
  markRead: (id) => patientService.markNotificationRead(id),
  markAllRead: () => patientService.markAllNotificationsRead(),
};

export const mastersService = {
  all: async () => {
    const [specialtiesRes, hospitalsRes] = await Promise.allSettled([
      doctorService.getSpecialties({ page: 1, limit: 100 }),
      doctorService.getHospitals({ page: 1, limit: 100 }),
    ]);
    const specialties =
      specialtiesRes.status === 'fulfilled'
        ? specialtiesRes.value?.items || (Array.isArray(specialtiesRes.value) ? specialtiesRes.value : [])
        : [];
    const hospitals =
      hospitalsRes.status === 'fulfilled'
        ? hospitalsRes.value?.items || (Array.isArray(hospitalsRes.value) ? hospitalsRes.value : [])
        : [];
    return {
      countries: [
        { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸' },
        { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧' },
        { code: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦' },
        { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺' },
        { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪' },
        { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪' },
        { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬' },
        { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳' },
      ],
      specialties: Array.isArray(specialties)
        ? specialties.map((s) => s.name || s.specialty_name || s)
        : [],
      cities: ['New Delhi', 'Mumbai', 'Chennai', 'Bengaluru', 'Hyderabad'],
      hospitals: Array.isArray(hospitals)
        ? hospitals.map((h) => h.name || h.hospital_name || h)
        : [],
      languages: ['English', 'Hindi', 'Arabic', 'French', 'Swahili'],
    };
  },
};
