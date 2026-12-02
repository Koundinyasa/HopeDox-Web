import doctorApiClient, { unwrapDoctorData } from './doctorApi';

/**
 * Doctor Profile & Onboarding Service
 * Endpoints:
 * - GET  /doctor-portal/profile
 * - POST /doctor-portal/onboarding/draft
 * - GET  /doctor-portal/onboarding/draft
 * - POST /doctor-portal/onboarding/complete
 */
export const doctorProfileService = {
  /**
   * 2.1 Get Doctor Profile
   * GET /doctor-portal/profile
   */
  getProfile: async () => {
    const res = await doctorApiClient.get('/doctor-portal/profile');
    return unwrapDoctorData(res);
  },

  /**
   * 2.3 Get Onboarding Draft
   * GET /doctor-portal/onboarding/draft
   */
  getOnboardingDraft: async () => {
    const res = await doctorApiClient.get('/doctor-portal/onboarding/draft');
    return unwrapDoctorData(res);
  },

  /**
   * 2.2 Save Onboarding Draft
   * POST /doctor-portal/onboarding/draft
   */
  saveOnboardingDraft: async ({
    doctorName,
    gender,
    qualification,
    experienceYears,
    briefProfile,
    department,
    specialty,
    primaryAffiliation,
    hospitalName,
    city,
    state,
    country,
    email,
    countryCode,
    mobileNumber,
    comments,
  }) => {
    const payload = {
      onboardingPayload: {
        doctorName: String(doctorName || '').trim(),
        gender: gender || 'Prefer not to say',
        qualification: String(qualification || '').trim(),
        experienceYears: Number(experienceYears) || 0,
        briefProfile: String(briefProfile || '').trim(),
        department: String(department || '').trim(),
        specialty: String(specialty || '').trim(),
        primaryAffiliation: String(primaryAffiliation || '').trim(),
        hospitalName: String(hospitalName || '').trim(),
        city: String(city || '').trim(),
        state: String(state || '').trim(),
        country: String(country || 'India').trim(),
        email: String(email || '').trim(),
        countryCode: String(countryCode || '+91').trim(),
        mobileNumber: String(mobileNumber || '').trim(),
        comments: String(comments || '').trim(),
      },
    };
    const res = await doctorApiClient.post('/doctor-portal/onboarding/draft', payload);
    return res;
  },

  /**
   * 2.4 Complete Onboarding
   * POST /doctor-portal/onboarding/complete
   * Documented as having no request body; submits the saved onboarding draft.
   */
  completeOnboarding: async () => {
    const res = await doctorApiClient.post('/doctor-portal/onboarding/complete');
    return res;
  },
};

export default doctorProfileService;
