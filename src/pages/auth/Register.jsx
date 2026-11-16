import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiCheckCircle, FiArrowRight, FiShield, FiRefreshCw, FiArrowLeft } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import toast from 'react-hot-toast';
import { Alert, Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

export default function Register() {
  const { register, verifyRegistration, resendOtp, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Views: 'REGISTER' | 'VERIFY' | 'SUCCESS'
  const [view, setView] = useState('REGISTER');

  // Registration Form State
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState('');

  // OTP Verification State
  const [regData, setRegData] = useState({ userId: null, email: '', fullName: '' });
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const otpInputRef = useRef(null);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // Focus OTP input when switching to VERIFY view
  useEffect(() => {
    if (view === 'VERIFY' && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [view]);

  const setField = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((errs) => ({ ...errs, [k]: '' }));
  };

  const validateRegister = () => {
    const errs = {};
    if (!form.fullName || form.fullName.trim().length < 2) {
      errs.fullName = 'Full name must be at least 2 characters';
    }
    if (!form.email || !EMAIL_RE.test(form.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!form.password || form.password.length < 8) {
      errs.password = 'Password must be at least 8 characters';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // 1. Submit Registration (POST /api/v1/auth/register)
  const onSubmitRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateRegister()) return;

    setLoading('register');
    try {
      const res = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      // Extract userId from response: { id } or { userId }
      const userId = res?.id || res?.userId || res?.data?.id || res?.data?.userId;
      const normalizedEmail = form.email.trim().toLowerCase();

      setRegData({
        userId: userId ? Number(userId) : null,
        email: normalizedEmail,
        fullName: form.fullName.trim(),
      });

      setView('VERIFY');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(res?.message || 'Account created! Enter the verification code sent to your email.');
    } catch (err) {
      const msg = err.message || 'Could not create your account. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading('');
    }
  };

  // 2. Submit OTP Verification (POST /api/v1/auth/verify-registration)
  const onSubmitOtp = async (e) => {
    e.preventDefault();
    setOtpError('');
    setError('');

    const cleanCode = otpCode.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setOtpError('Verification code must contain exactly 6 digits');
      return;
    }

    if (!regData.userId) {
      setOtpError('Registration session missing. Please register again.');
      return;
    }

    setLoading('verify');
    try {
      const res = await verifyRegistration({
        userId: Number(regData.userId),
        destination: regData.email,
        purpose: 'REGISTRATION',
        code: cleanCode,
      });

      toast.success(res?.message || 'Email verified successfully!');

      // If backend returned access token (auto sign-in), redirect to dashboard
      if (res?.sessionToken || res?.accessToken || res?.tokens?.sessionToken || res?.tokens?.accessToken) {
        navigate('/dashboard', { replace: true });
        return;
      }

      // Otherwise show success step or navigate to login
      setView('SUCCESS');
    } catch (err) {
      const msg = err.message || 'Invalid or expired verification code.';
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setLoading('');
    }
  };

  // 3. Resend OTP (POST /api/v1/auth/resend-verification)
  const onResendOtp = async () => {
    if (cooldown > 0 || loading) return;
    setLoading('resend');
    setOtpError('');
    try {
      const res = await resendOtp({ email: regData.email });
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success(res?.message || `A new verification code has been sent to ${regData.email}`);
    } catch (err) {
      const msg = err.message || 'Failed to resend code. Please try again.';
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setLoading('');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading('google');
    try {
      await loginWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-in failed');
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="stack" style={{ gap: 22 }}>
      {/* ==================== VIEW 1: REGISTRATION ==================== */}
      {view === 'REGISTER' && (
        <>
          <div>
            <h1 className="auth__title">Create Your Account</h1>
            <p className="auth__sub">Join HopeDox to access quality healthcare in India</p>
          </div>

          <Alert onClose={() => setError('')}>{error}</Alert>

          <Button
            variant="social"
            size="lg"
            block
            icon={<FcGoogle />}
            loading={loading === 'google'}
            onClick={handleGoogleLogin}
          >
            Continue with Google
          </Button>

          <div className="divider">or continue with email</div>

          <form className="stack" onSubmit={onSubmitRegister} noValidate>
            <Input
              label="Full Name"
              icon={<FiUser />}
              placeholder="e.g. John Doe"
              autoComplete="name"
              value={form.fullName}
              onChange={setField('fullName')}
              error={errors.fullName}
              required
            />

            <Input
              label="Email Address"
              type="email"
              icon={<FiMail />}
              placeholder="e.g. john@example.com"
              autoComplete="email"
              value={form.email}
              onChange={setField('email')}
              error={errors.email}
              required
            />

            <Input
              label="Create Password"
              type="password"
              icon={<FiLock />}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={form.password}
              onChange={setField('password')}
              error={errors.password}
              required
            />

            <Button type="submit" size="lg" block loading={loading === 'register'}>
              Create Account
            </Button>
          </form>

          <p className="auth__switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </>
      )}

      {/* ==================== VIEW 2: OTP VERIFICATION ==================== */}
      {view === 'VERIFY' && (
        <>
          <div>
            <h1 className="auth__title">Verify Your Email</h1>
            <p className="auth__sub">
              We sent a 6-digit code to <strong>{regData.email}</strong>
            </p>
          </div>

          <Alert onClose={() => setOtpError('')}>{otpError}</Alert>

          <form className="stack" onSubmit={onSubmitOtp} noValidate>
            <div className="otp-container">
              <label htmlFor="otp-input" className="text-sm fw-600" style={{ color: 'var(--text-2)' }}>
                Enter 6-digit verification code
              </label>
              <input
                id="otp-input"
                ref={otpInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="••••••"
                value={otpCode}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtpCode(val);
                  if (otpError) setOtpError('');
                }}
                className="otp-input-field"
                aria-invalid={!!otpError}
                required
              />
            </div>

            <Button
              type="submit"
              size="lg"
              block
              loading={loading === 'verify'}
              disabled={otpCode.length !== 6 || loading === 'verify'}
            >
              Verify & Complete Registration
            </Button>

            <div className="otp-actions">
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setView('REGISTER');
                  setOtpCode('');
                  setOtpError('');
                }}
              >
                <FiArrowLeft style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Change email
              </button>

              <div className="otp-resend">
                {cooldown > 0 ? (
                  <span>Resend code in {cooldown}s</span>
                ) : (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={onResendOtp}
                    disabled={loading === 'resend'}
                  >
                    <FiRefreshCw style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Resend code
                  </button>
                )}
              </div>
            </div>
          </form>
        </>
      )}

      {/* ==================== VIEW 3: SUCCESS ==================== */}
      {view === 'SUCCESS' && (
        <div className="register-done">
          <FiCheckCircle className="register-done__icon" />
          <h1 className="auth__title">You're All Set!</h1>
          <p className="auth__sub">
            Your email has been verified and your account is ready.
          </p>
          <div className="stack" style={{ width: '100%', gap: 10, marginTop: 16 }}>
            <Button
              size="lg"
              block
              onClick={() => navigate('/login', { replace: true })}
              iconRight={<FiArrowRight />}
            >
              Proceed to Sign In
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
