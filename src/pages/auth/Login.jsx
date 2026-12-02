import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiMail, FiLock } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { FaApple } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { Alert, Button, Checkbox, Input, Modal } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login, loginWithGoogle, loginWithApple, forgotPassword } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/dashboard';
  const justVerified = params.get('verified') === 'true';
  const initialEmail = params.get('email') || '';

  const [form, setForm] = useState({
    identifier: initialEmail,
    password: '',
    remember: true,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState('');
  const [forgot, setForgot] = useState({ open: false, email: '', sent: false, loading: false });

  const setField = (k) => (e) => {
    setForm((f) => ({
      ...f,
      [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value,
    }));
    if (errors[k]) setErrors((errs) => ({ ...errs, [k]: '' }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = {};

    const cleanIdentifier = form.identifier.trim();
    if (!cleanIdentifier) {
      errs.identifier = 'Enter your email address';
    } else if (cleanIdentifier.includes('@') && !EMAIL_RE.test(cleanIdentifier)) {
      errs.identifier = 'Enter a valid email address';
    }

    if (!form.password) {
      errs.password = 'Enter your password';
    }

    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading('login');
    try {
      const user = await login({
        identifier: cleanIdentifier,
        password: form.password,
        deviceName: 'Web Browser',
      });
      const name = user?.fullName || user?.name || 'there';
      toast.success(`Welcome back, ${name}!`);

      // Determine role-based destination
      const isDoctor = user?.role === 'doctor';
      const needsOnboarding =
        isDoctor &&
        (user?.onboardingStatus === 'PENDING' ||
          user?.onboardingStatus === 'DRAFT' ||
          (user?.onboardingStatus && user?.onboardingStatus !== 'COMPLETED'));
      const defaultDest = isDoctor
        ? needsOnboarding
          ? '/doctor/profile'
          : '/doctor/dashboard'
        : '/dashboard';
      const destination = redirect && redirect !== '/dashboard' ? redirect : defaultDest;

      navigate(destination, { replace: true });
    } catch (err) {
      const msg = err.message || 'Invalid email or password. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading('');
    }
  };

  const runSocial = async (kind, fn) => {
    setError('');
    setLoading(kind);
    try {
      await fn();
      toast.success('Signed in successfully!');
      navigate(redirect, { replace: true });
    } catch (err) {
      const msg = err.message || 'Social sign-in failed. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading('');
    }
  };

  const sendReset = async (e) => {
    e.preventDefault();
    const cleanEmail = forgot.email.trim();
    if (!EMAIL_RE.test(cleanEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setForgot((f) => ({ ...f, loading: true }));
    try {
      await forgotPassword({ email: cleanEmail });
      setForgot((f) => ({ ...f, sent: true, loading: false }));
      toast.success('Reset link sent to your email.');
    } catch (err) {
      const msg = err.message || 'Could not send reset link. Please check the email and try again.';
      toast.error(msg);
      setForgot((f) => ({ ...f, loading: false }));
    }
  };

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div>
        <h1 className="auth__title">Welcome Back</h1>
        <p className="auth__sub">Sign in to continue your healthcare journey</p>
      </div>

      {justVerified && (
        <Alert tone="success" onClose={() => {}}>
          Your email has been verified! Please sign in with your credentials.
        </Alert>
      )}

      <Alert onClose={() => setError('')}>{error}</Alert>

      <form className="stack" onSubmit={onSubmit} noValidate>
        <Input
          label="Email Address"
          type="email"
          icon={<FiMail />}
          placeholder="Enter your email"
          autoComplete="username"
          value={form.identifier}
          onChange={setField('identifier')}
          error={errors.identifier}
          required
        />

        <Input
          label="Password"
          type="password"
          icon={<FiLock />}
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={setField('password')}
          error={errors.password}
          required
        />

        <div className="row-between">
          <Checkbox
            label="Remember me"
            checked={form.remember}
            onChange={setField('remember')}
          />
          <button
            type="button"
            className="link-btn"
            onClick={() => setForgot({ open: true, email: form.identifier, sent: false, loading: false })}
          >
            Forgot password?
          </button>
        </div>

        <Button type="submit" size="lg" block loading={loading === 'login'}>
          Sign In
        </Button>
      </form>

      <div className="divider">or continue with</div>

      <div className="social-grid">
        <Button
          variant="social"
          size="lg"
          block
          icon={<FcGoogle />}
          loading={loading === 'google'}
          onClick={() => runSocial('google', loginWithGoogle)}
        >
          Continue with Google
        </Button>
        <Button
          variant="social"
          size="lg"
          block
          icon={<FaApple />}
          loading={loading === 'apple'}
          onClick={() => runSocial('apple', loginWithApple)}
        >
          Continue with Apple
        </Button>
      </div>

      <p className="auth__switch">
        Don't have an account? <Link to="/register">Create an account</Link>
      </p>

      {/* Forgot Password Modal */}
      <Modal
        open={forgot.open}
        onClose={() => setForgot((f) => ({ ...f, open: false }))}
        title="Reset your password"
        size="sm"
      >
        {forgot.sent ? (
          <div className="stack" style={{ gap: 14 }}>
            <Alert tone="success">
              If an account exists for <strong>{forgot.email}</strong>, we have sent password reset instructions.
            </Alert>
            <Button
              block
              onClick={() => setForgot({ open: false, email: '', sent: false, loading: false })}
            >
              Done
            </Button>
          </div>
        ) : (
          <form className="stack" onSubmit={sendReset} noValidate>
            <p className="muted text-sm">
              Enter your email address and we will send you a password reset link.
            </p>
            <Input
              type="email"
              icon={<FiMail />}
              placeholder="Enter your email"
              value={forgot.email}
              onChange={(e) => setForgot((f) => ({ ...f, email: e.target.value }))}
              required
            />
            <Button type="submit" block loading={forgot.loading}>
              Send reset instructions
            </Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
