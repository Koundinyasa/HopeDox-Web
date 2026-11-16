import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiLock, FiKey } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { Alert, Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export default function ResetPassword() {
  const { resetPassword } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tokenFromUrl = params.get('token') || '';

  const [form, setForm] = useState({
    token: tokenFromUrl,
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((errs) => ({ ...errs, [k]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.token.trim()) {
      errs.token = 'Reset token is required';
    }
    if (!form.newPassword || form.newPassword.length < 8) {
      errs.newPassword = 'Password must be at least 8 characters';
    }
    if (form.newPassword !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await resetPassword({
        token: form.token.trim(),
        newPassword: form.newPassword,
      });

      toast.success(res?.message || 'Password reset successfully! Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = err.message || 'Could not reset password. The link or token may be expired.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div>
        <h1 className="auth__title">Reset Your Password</h1>
        <p className="auth__sub">Create a strong new password for your account</p>
      </div>

      <Alert onClose={() => setError('')}>{error}</Alert>

      <form className="stack" onSubmit={onSubmit} noValidate>
        <Input
          label="Reset Token / Code"
          type="text"
          icon={<FiKey />}
          placeholder="Paste your reset token"
          value={form.token}
          onChange={setField('token')}
          error={errors.token}
          required
        />

        <Input
          label="New Password"
          type="password"
          icon={<FiLock />}
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={setField('newPassword')}
          error={errors.newPassword}
          required
        />

        <Input
          label="Confirm New Password"
          type="password"
          icon={<FiLock />}
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={setField('confirmPassword')}
          error={errors.confirmPassword}
          required
        />

        <Button type="submit" size="lg" block loading={loading}>
          Set New Password
        </Button>
      </form>

      <p className="auth__switch">
        Remember your password? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}

