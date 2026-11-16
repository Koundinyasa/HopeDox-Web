// Sample data used when VITE_USE_MOCK=true. Shapes match what the services expect from the backend.

export const mockUser = {
  id: 'p-1001',
  fullName: 'John Smith',
  email: 'john.smith@example.com',
  mobile: '+1 555 010 2030',
  country: 'United States',
};

export const countries = [
  { code: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪' },
  { code: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦' },
  { code: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬' },
  { code: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪' },
  { code: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩' },
  { code: 'IQ', name: 'Iraq', dialCode: '+964', flag: '🇮🇶' },
  { code: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲' },
  { code: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺' },
  { code: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳' },
];

export const specialties = ['Medical Oncology', 'Cardiology', 'Orthopaedics', 'Neurology', 'Hepatology', 'Nephrology', 'Gastroenterology'];
export const cities = ['Chennai', 'New Delhi', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Gurugram'];
export const hospitals = ['Apollo Hospitals', 'Fortis Hospitals', 'Manipal Hospitals', 'Medanta', 'Kokilaben Hospital', 'Max Healthcare'];
export const languages = ['English', 'Hindi', 'Arabic', 'Tamil', 'Bengali', 'French'];

export const doctors = [
  { id: 'd1', name: 'Dr. Arvind Rao', specialty: 'Medical Oncologist', specialtyGroup: 'Medical Oncology', hospital: 'Apollo Hospitals', city: 'Chennai', rating: 4.9, reviews: 320, experienceYears: 22, languages: ['English', 'Hindi', 'Tamil'], fee: 60, photoUrl: '', isFavorite: false, about: 'Senior medical oncologist with over two decades of experience in solid tumours, targeted therapy and immunotherapy.' },
  { id: 'd2', name: 'Dr. Priya Menon', specialty: 'Cardiologist', specialtyGroup: 'Cardiology', hospital: 'Fortis Hospitals', city: 'New Delhi', rating: 4.8, reviews: 280, experienceYears: 18, languages: ['English', 'Hindi'], fee: 55, photoUrl: '', isFavorite: true, about: 'Interventional cardiologist focused on complex angioplasty, structural heart disease and preventive cardiology.' },
  { id: 'd3', name: 'Dr. Sameer Khan', specialty: 'Orthopedic Surgeon', specialtyGroup: 'Orthopaedics', hospital: 'Manipal Hospitals', city: 'Bengaluru', rating: 4.8, reviews: 210, experienceYears: 16, languages: ['English', 'Hindi', 'Arabic'], fee: 50, photoUrl: '', isFavorite: false, about: 'Joint replacement and sports injury specialist with a focus on minimally invasive and robotic surgery.' },
  { id: 'd4', name: 'Dr. Kavita Sharma', specialty: 'Hepatologist', specialtyGroup: 'Hepatology', hospital: 'Medanta', city: 'Gurugram', rating: 4.9, reviews: 190, experienceYears: 20, languages: ['English', 'Hindi'], fee: 65, photoUrl: '', isFavorite: false, about: 'Liver specialist experienced in liver transplant evaluation, cirrhosis and fatty liver disease.' },
  { id: 'd5', name: 'Dr. Rahul Nair', specialty: 'Neurologist', specialtyGroup: 'Neurology', hospital: 'Kokilaben Hospital', city: 'Mumbai', rating: 4.7, reviews: 164, experienceYears: 14, languages: ['English', 'Hindi', 'French'], fee: 50, photoUrl: '', isFavorite: false, about: 'Neurologist treating epilepsy, stroke, movement disorders and headache.' },
  { id: 'd6', name: 'Dr. Fatima Siddiqui', specialty: 'Nephrologist', specialtyGroup: 'Nephrology', hospital: 'Max Healthcare', city: 'New Delhi', rating: 4.8, reviews: 142, experienceYears: 15, languages: ['English', 'Hindi', 'Arabic'], fee: 55, photoUrl: '', isFavorite: false, about: 'Kidney specialist covering dialysis care and kidney transplant work-up.' },
  { id: 'd7', name: 'Dr. Anand Iyer', specialty: 'Gastroenterologist', specialtyGroup: 'Gastroenterology', hospital: 'Apollo Hospitals', city: 'Hyderabad', rating: 4.7, reviews: 133, experienceYears: 17, languages: ['English', 'Tamil', 'Hindi'], fee: 50, photoUrl: '', isFavorite: false, about: 'Gastroenterologist with expertise in advanced endoscopy and inflammatory bowel disease.' },
];

export const consultationTypes = [
  { id: 'video', title: 'Video Consultation', description: 'Consult online from your location' },
  { id: 'phone', title: 'Phone Consultation', description: 'Talk to the doctor' },
  { id: 'in_person', title: 'In-Person Consultation', description: 'At hospital (after travel)' },
];

export const reports = [
  { id: 'r1', name: 'MRI Abdomen', category: 'imaging', date: '2026-10-12', fileType: 'PDF', sizeBytes: 8.4 * 1024 * 1024, url: '#' },
  { id: 'r2', name: 'Blood Test Report', category: 'lab', date: '2026-10-05', fileType: 'PDF', sizeBytes: 1.2 * 1024 * 1024, url: '#' },
  { id: 'r3', name: 'Previous Treatment Summary', category: 'summary', date: '2026-09-20', fileType: 'PDF', sizeBytes: 3.1 * 1024 * 1024, url: '#' },
  { id: 'r4', name: 'Prescription', category: 'prescription', date: '2026-09-18', fileType: 'PDF', sizeBytes: 0.8 * 1024 * 1024, url: '#' },
  { id: 'r5', name: 'CT Scan', category: 'imaging', date: '2026-09-10', fileType: 'PDF', sizeBytes: 6.5 * 1024 * 1024, url: '#' },
];

export const carePlan = {
  title: 'Liver Treatment Evaluation',
  currentStep: 2,
  steps: [
    { key: 'consultation', label: 'Consultation', status: 'Done' },
    { key: 'reports', label: 'Reports', status: 'Uploaded' },
    { key: 'treatment', label: 'Treatment', status: 'Options' },
    { key: 'visit', label: 'Plan Visit', status: '' },
  ],
};

export const appointments = [
  { id: 'a1', doctorId: 'd4', doctorName: 'Dr. Kavita Sharma', specialty: 'Hepatologist', hospital: 'Medanta, Gurugram', type: 'video', dateTime: '2026-11-18T15:30:00+05:30', status: 'Confirmed' },
  { id: 'a2', doctorId: 'd1', doctorName: 'Dr. Arvind Rao', specialty: 'Medical Oncologist', hospital: 'Apollo Hospitals, Chennai', type: 'phone', dateTime: '2026-10-28T11:00:00+05:30', status: 'Completed' },
];

export const coordinator = {
  id: 'c1',
  name: 'Anita Sharma',
  role: 'International Patient Coordinator',
  online: true,
  phone: '+91 98765 43210',
  photoUrl: '',
};

export const messages = [
  { id: 'm1', from: 'coordinator', text: "Hello John, welcome to HopeDox! I'm Anita, your care coordinator. I'll be with you throughout your journey.", sentAt: '2026-11-13T10:30:00+05:30' },
  { id: 'm2', from: 'patient', text: 'Thank you! I have uploaded my reports. Could you please help me plan the next steps?', sentAt: '2026-11-13T10:32:00+05:30', status: 'read' },
  { id: 'm3', from: 'coordinator', text: "Sure! I'll review your reports and share recommended doctors and treatment options shortly.", sentAt: '2026-11-13T10:33:00+05:30' },
];

export const travelServices = [
  { id: 'visa', title: 'Visa Assistance', description: 'Guidance on medical visa and documentation' },
  { id: 'travel', title: 'Travel Planning', description: 'Flight options and travel itinerary support' },
  { id: 'pickup', title: 'Airport Pickup', description: 'Assistance on arrival in India' },
  { id: 'stay', title: 'Accommodation', description: 'Recommended hotels near hospitals' },
  { id: 'local', title: 'Local Support', description: 'Interpreter and on-ground assistance' },
];

export const notifications = [
  { id: 'n1', title: 'Report reviewed', body: 'Your MRI Abdomen has been reviewed by your coordinator.', createdAt: '2026-11-13T09:10:00+05:30', read: false },
  { id: 'n2', title: 'Consultation confirmed', body: 'Video consultation with Dr. Kavita Sharma on 18 Nov, 3:30 PM IST.', createdAt: '2026-11-12T18:00:00+05:30', read: false },
  { id: 'n3', title: 'Welcome to HopeDox', body: 'Your care coordinator Anita will guide you.', createdAt: '2026-11-10T12:00:00+05:30', read: true },
];
