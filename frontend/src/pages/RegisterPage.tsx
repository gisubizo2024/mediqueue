import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthLayout from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError, storeSession, type AuthUser } from '@/lib/api';

interface RegisterResponse {
  token: string;
  user: AuthUser;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await api<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      storeSession(res.token, res.user);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.errors ?? {});
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout active="register">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-600">
        Patient registration
      </p>
      <h2 className="mt-1.5 text-3xl font-bold text-gray-900">Create your account</h2>
      <p className="mt-1.5 text-sm text-gray-500">Book your next visit. Keep track of your place.</p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Full name</Label>
          <Input
            id="full_name"
            placeholder="e.g. Alex Lane"
            value={form.full_name}
            onChange={update('full_name')}
            className="h-11 rounded-xl"
          />
          {fieldErrors.full_name && (
            <p className="text-xs text-red-600">{fieldErrors.full_name[0]}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone">Phone number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="e.g. +1 202 555 0148"
            value={form.phone}
            onChange={update('phone')}
            className="h-11 rounded-xl"
          />
          {fieldErrors.phone && <p className="text-xs text-red-600">{fieldErrors.phone[0]}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={update('email')}
            className="h-11 rounded-xl"
          />
          {fieldErrors.email && <p className="text-xs text-red-600">{fieldErrors.email[0]}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Create a password"
            value={form.password}
            onChange={update('password')}
            className="h-11 rounded-xl"
          />
          {fieldErrors.password && <p className="text-xs text-red-600">{fieldErrors.password[0]}</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full rounded-full bg-blue-600 text-sm font-semibold hover:bg-blue-700"
        >
          {loading ? 'Creating account…' : 'Create patient account'}
        </Button>
      </form>

      <div className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
        Staff accounts are created by a clinic administrator.
      </div>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
