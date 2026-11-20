import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import AuthLayout from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api, ApiError, storeSession, type AuthUser } from '@/lib/api';

interface LoginResponse {
  token: string;
  user: AuthUser;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      storeSession(res.token, res.user);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout active="login">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-600">
        Welcome back
      </p>
      <h2 className="mt-1.5 text-3xl font-bold text-gray-900">Good to see you again</h2>
      <p className="mt-1.5 text-sm text-gray-500">Log in to manage appointments and queues.</p>

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            className="h-11 rounded-xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            className="h-11 rounded-xl"
          />
        </div>

        <p className="text-xs leading-relaxed text-gray-500">
          One login for patients, doctors, receptionists and administrators.
        </p>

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
          {loading ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <div className="mt-5 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-500">
        Staff accounts are created by a clinic administrator.
      </div>

      <p className="mt-6 text-center text-sm text-gray-600">
        New to MediQueue?{' '}
        <Link to="/register" className="font-medium text-blue-600 hover:text-blue-700">
          Register as a patient
        </Link>
      </p>
    </AuthLayout>
  );
}
