import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { doctorProfileService } from '../services/doctorProfileService';
import { mapDoctorProfile } from '../utils/doctorMappers';
import { doctorDepartments } from '../data/doctorMockData';

const AFFILIATION_OPTIONS = [
  { value: 'HOSPITAL', label: 'Hospital' },
  { value: 'CLINIC', label: 'Clinic' },
  { value: 'INDEPENDENT', label: 'Independent Practice' },
];

const COUNTRY_CODES = ['+91', '+1', '+44', '+65', '+971', '+61'];

export default function DoctorProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    doctorName: user?.fullName || '',
    gender: user?.gender || '',
    qualification: user?.qualification || '',
    experienceYears: user?.experienceYears ?? '',
    briefProfile: user?.about || '',
    department: user?.department || '',
    specialty: user?.speciality || '',
    primaryAffiliation: user?.primaryAffiliation || '',
    hospitalName: user?.hospitalName || '',
    city: user?.city || '',
    state: user?.state || '',
    country: user?.country || 'India',
    email: user?.email || '',
    countryCode: user?.countryCode || '+91',
    mobileNumber: user?.phone || '',
    comments: user?.comments || '',
  });

  const loadProfileAndDraft = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, draftRes] = await Promise.allSettled([
        doctorProfileService.getProfile(),
        doctorProfileService.getOnboardingDraft(),
      ]);

      const profileData =
        profileRes.status === 'fulfilled' && profileRes.value
          ? mapDoctorProfile(profileRes.value)
          : null;

      const rawDraft = draftRes.status === 'fulfilled' ? draftRes.value : null;
      const draftPayload = rawDraft?.onboardingPayload || rawDraft?.draft || rawDraft || {};

      if (profileData) {
        updateUser?.(profileData);
      }

      setForm((prev) => ({
        ...prev,
        doctorName: draftPayload?.doctorName || profileData?.fullName || prev.doctorName,
        gender: draftPayload?.gender || profileData?.gender || prev.gender,
        qualification: draftPayload?.qualification || profileData?.qualification || prev.qualification,
        experienceYears:
          draftPayload?.experienceYears ?? profileData?.experienceYears ?? prev.experienceYears,
        briefProfile:
          draftPayload?.briefProfile || draftPayload?.about || profileData?.about || prev.briefProfile,
        department: draftPayload?.department || profileData?.department || prev.department,
        specialty:
          draftPayload?.specialty || draftPayload?.speciality || profileData?.speciality || prev.specialty,
        primaryAffiliation:
          draftPayload?.primaryAffiliation || profileData?.primaryAffiliation || prev.primaryAffiliation,
        hospitalName: draftPayload?.hospitalName || profileData?.hospitalName || prev.hospitalName,
        city: draftPayload?.city || profileData?.city || prev.city,
        state: draftPayload?.state || profileData?.state || prev.state,
        country: draftPayload?.country || profileData?.country || prev.country || 'India',
        email: draftPayload?.email || profileData?.email || prev.email,
        countryCode: draftPayload?.countryCode || profileData?.countryCode || prev.countryCode || '+91',
        mobileNumber:
          draftPayload?.mobileNumber || draftPayload?.phone || profileData?.phone || prev.mobileNumber,
        comments: draftPayload?.comments ?? profileData?.comments ?? prev.comments,
      }));

      if (profileRes.status === 'rejected' && draftRes.status === 'rejected') {
        setError(profileRes.reason?.message || 'Unable to load doctor profile.');
      }
    } catch (err) {
      setError(err.message || 'Unable to load doctor profile.');
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    loadProfileAndDraft();
  }, [loadProfileAndDraft]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSaveDraft = async (andContinue = false) => {
    setSaving(true);
    try {
      await doctorProfileService.saveOnboardingDraft({
        doctorName: form.doctorName,
        gender: form.gender || 'Prefer not to say',
        qualification: form.qualification,
        experienceYears: form.experienceYears,
        briefProfile: form.briefProfile,
        department: form.department,
        specialty: form.specialty,
        primaryAffiliation: form.primaryAffiliation,
        hospitalName: form.hospitalName,
        city: form.city,
        state: form.state,
        country: form.country,
        email: form.email,
        countryCode: form.countryCode,
        mobileNumber: form.mobileNumber,
        comments: form.comments,
      });

      updateUser?.({
        fullName: form.doctorName,
        name: form.doctorName,
        gender: form.gender,
        qualification: form.qualification,
        experienceYears: Number(form.experienceYears) || 0,
        about: form.briefProfile,
        department: form.department,
        speciality: form.specialty,
        primaryAffiliation: form.primaryAffiliation,
        hospitalName: form.hospitalName,
        city: form.city,
        state: form.state,
        country: form.country,
        countryCode: form.countryCode,
        phone: form.mobileNumber,
        comments: form.comments,
      });

      toast.success('Onboarding draft saved successfully!');
      if (andContinue) {
        navigate('/doctor/settings');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save onboarding draft.');
    } finally {
      setSaving(false);
    }
  };

  // Ensure any backend-provided department or affiliation is selectable
  const departmentOptions =
    form.department && !doctorDepartments.includes(form.department)
      ? [form.department, ...doctorDepartments]
      : doctorDepartments;

  const affiliationValues = AFFILIATION_OPTIONS.map((o) => o.value);
  const affiliationOptions =
    form.primaryAffiliation && !affiliationValues.includes(form.primaryAffiliation)
      ? [{ value: form.primaryAffiliation, label: form.primaryAffiliation }, ...AFFILIATION_OPTIONS]
      : AFFILIATION_OPTIONS;

  return (
    <main className="doctor-main">
      <div className="doctor-page-container">
        {/* Top helper row matching PDF Page 1 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
          <div className="doctor-stepper" style={{ marginBottom: 0 }}>
            <div className="doctor-stepper__step is-active">
              <span className="doctor-stepper__num">1</span>
              <span>Profile</span>
            </div>
            <div className="doctor-stepper__line" style={{ width: 48 }} />
            <div
              className="doctor-stepper__step"
              onClick={() => navigate('/doctor/settings')}
              style={{ cursor: 'pointer' }}
            >
              <span className="doctor-stepper__num">2</span>
              <span>Calendar</span>
            </div>
          </div>

          <a
            href="mailto:support@hopedox.com"
            style={{ fontSize: 13.5, fontWeight: 600, color: '#144e3f', textDecoration: 'none' }}
          >
            Need help?
          </a>
        </div>

        <div style={{ marginBottom: 22 }}>
          <h1 className="doctor-welcome__heading" style={{ fontSize: '1.85rem', marginBottom: 6 }}>
            Set up your doctor profile
          </h1>
          <p className="doctor-welcome__date">
            Patients see this when they book with you on HopeDox. You can edit it any time from Profile.
          </p>
        </div>

        {error && (
          <div className="doctor-error-box" style={{ marginBottom: 18 }}>
            <span>{error}</span>
            <button type="button" className="doctor-pagination__btn" onClick={loadProfileAndDraft}>
              Retry
            </button>
          </div>
        )}

        <div className="doctor-form-card">
          {loading ? (
            <div className="doctor-empty-state">Loading doctor profile…</div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); handleSaveDraft(false); }}>
              {/* Personal details */}
              <div className="doctor-form-section">
                <h2 className="doctor-form-section__title">Personal details</h2>

                <div style={{ marginBottom: 16 }}>
                  <label className="field__label" htmlFor="doctor-name">
                    Doctor name <span style={{ color: '#d94848' }}>*</span>
                  </label>
                  <input
                    id="doctor-name"
                    type="text"
                    className="input field__control"
                    placeholder="e.g. Dr. Robin Hall"
                    value={form.doctorName}
                    onChange={handleChange('doctorName')}
                    required
                  />
                </div>

                <div>
                  <label className="field__label">
                    Gender <span style={{ color: '#d94848' }}>*</span>
                  </label>
                  <div className="doctor-radio-group">
                    {['Female', 'Male', 'Other', 'Prefer not to say'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`doctor-radio-chip ${form.gender === g ? 'is-selected' : ''}`}
                        onClick={() => setForm((prev) => ({ ...prev, gender: g }))}
                      >
                        <span className="doctor-radio-circle" aria-hidden="true" />
                        <span>{g}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Professional details */}
              <div className="doctor-form-section">
                <h2 className="doctor-form-section__title">Professional details</h2>

                <div className="doctor-form-grid" style={{ marginBottom: 16 }}>
                  <div>
                    <label className="field__label" htmlFor="qualification">
                      Qualification <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <input
                      id="qualification"
                      type="text"
                      className="input field__control"
                      placeholder="e.g. MBBS, MD"
                      value={form.qualification}
                      onChange={handleChange('qualification')}
                      required
                    />
                  </div>

                  <div>
                    <label className="field__label" htmlFor="experience-years">
                      Years of experience <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <input
                      id="experience-years"
                      type="number"
                      min="0"
                      max="70"
                      className="input field__control"
                      placeholder="e.g. 8"
                      value={form.experienceYears}
                      onChange={handleChange('experienceYears')}
                      required
                    />
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label className="field__label" htmlFor="brief-profile">
                    Brief profile &amp; qualifications <span style={{ color: '#d94848' }}>*</span>
                  </label>
                  <textarea
                    id="brief-profile"
                    className="field__control textarea"
                    rows={4}
                    placeholder="Degrees, registrations, years of practice and areas of focus"
                    value={form.briefProfile}
                    onChange={handleChange('briefProfile')}
                    style={{ width: '100%', resize: 'vertical' }}
                    required
                  />
                  <span className="field__hint">A few sentences is enough. This appears on your public profile.</span>
                </div>

                <div className="doctor-form-grid">
                  <div>
                    <label className="field__label" htmlFor="department">
                      Department <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <select
                      id="department"
                      className="select field__control"
                      value={form.department}
                      onChange={handleChange('department')}
                      style={{ width: '100%' }}
                      required
                    >
                      <option value="">Select department</option>
                      {departmentOptions.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="field__label" htmlFor="specialty">
                      Speciality <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <input
                      id="specialty"
                      type="text"
                      className="input field__control"
                      placeholder="e.g. General Medicine"
                      value={form.specialty}
                      onChange={handleChange('specialty')}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Practice & location */}
              <div className="doctor-form-section">
                <h2 className="doctor-form-section__title">Practice &amp; location</h2>

                <div className="doctor-form-grid" style={{ marginBottom: 16 }}>
                  <div>
                    <label className="field__label" htmlFor="primary-affiliation">
                      Primary affiliation <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <select
                      id="primary-affiliation"
                      className="select field__control"
                      value={form.primaryAffiliation}
                      onChange={handleChange('primaryAffiliation')}
                      style={{ width: '100%' }}
                      required
                    >
                      <option value="">Select type</option>
                      {affiliationOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="field__label" htmlFor="hospital-name">
                      Hospital / clinic name
                    </label>
                    <input
                      id="hospital-name"
                      type="text"
                      className="input field__control"
                      placeholder="Name of your primary practice"
                      value={form.hospitalName}
                      onChange={handleChange('hospitalName')}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                  <div>
                    <label className="field__label" htmlFor="city">City</label>
                    <input
                      id="city"
                      type="text"
                      className="input field__control"
                      placeholder="City"
                      value={form.city}
                      onChange={handleChange('city')}
                    />
                  </div>

                  <div>
                    <label className="field__label" htmlFor="state">State</label>
                    <input
                      id="state"
                      type="text"
                      className="input field__control"
                      placeholder="State"
                      value={form.state}
                      onChange={handleChange('state')}
                    />
                  </div>

                  <div>
                    <label className="field__label" htmlFor="country">Country</label>
                    <select
                      id="country"
                      className="select field__control"
                      value={form.country}
                      onChange={handleChange('country')}
                      style={{ width: '100%' }}
                    >
                      <option value="India">India</option>
                      <option value="United States">United States</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Singapore">Singapore</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Contact */}
              <div className="doctor-form-section">
                <h2 className="doctor-form-section__title">Contact</h2>

                <div className="doctor-form-grid">
                  <div>
                    <label className="field__label" htmlFor="email-id">
                      Email ID <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <input
                      id="email-id"
                      type="email"
                      className="input field__control"
                      value={form.email}
                      onChange={handleChange('email')}
                      required
                    />
                  </div>

                  <div>
                    <label className="field__label" htmlFor="mobile-number">
                      Mobile number <span style={{ color: '#d94848' }}>*</span>
                    </label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <select
                        aria-label="Country code"
                        className="select field__control"
                        value={form.countryCode}
                        onChange={handleChange('countryCode')}
                        style={{ width: 88, flexShrink: 0 }}
                      >
                        {COUNTRY_CODES.map((code) => (
                          <option key={code} value={code}>{code}</option>
                        ))}
                      </select>
                      <input
                        id="mobile-number"
                        type="tel"
                        className="input field__control"
                        placeholder="9876543210"
                        value={form.mobileNumber}
                        onChange={handleChange('mobileNumber')}
                        style={{ flex: 1 }}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Comments */}
              <div className="doctor-form-section">
                <h2 className="doctor-form-section__title">Comments</h2>

                <div>
                  <label className="field__label" htmlFor="comments">
                    Anything else we should know? <span style={{ color: '#718096', fontWeight: 400 }}>(optional)</span>
                  </label>
                  <textarea
                    id="comments"
                    className="field__control textarea"
                    rows={3}
                    placeholder="Languages spoken, special requirements, notes for the HopeDox team"
                    value={form.comments}
                    onChange={handleChange('comments')}
                    style={{ width: '100%', resize: 'vertical' }}
                  />
                </div>
              </div>

              {/* Bottom Actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid #e2e8e3', flexWrap: 'wrap', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={saving}
                  onClick={() => handleSaveDraft(false)}
                >
                  {saving ? 'Saving…' : 'Save draft'}
                </button>

                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={saving}
                  onClick={() => handleSaveDraft(true)}
                >
                  {saving ? 'Saving…' : 'Continue to calendar →'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
