import { zodResolver } from '@hookform/resolvers/zod';
import { SCHOOL_PROFILE } from '@ssms/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';

import { useAuth } from '../app/auth-context.jsx';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(loginSchema) });

  if (isAuthenticated) return <Navigate replace to="/" />;

  const onSubmit = async (values) => {
    setError(null);
    try {
      const session = await login(values);
      navigate(
        session.user.mustChangePassword
          ? '/change-password'
          : (location.state?.from?.pathname ?? '/'),
        {
          replace: true,
        },
      );
    } catch {
      setError('Invalid email or password.');
    }
  };

  return (
    <main className="auth-layout">
      <aside className="auth-hero">
        <img
          className="auth-hero__crest"
          src="/images/crest.png"
          alt="Methodist Boys' High School crest"
        />
        <p className="auth-hero__kicker">{SCHOOL_PROFILE.shortName}</p>
        <h2>{SCHOOL_PROFILE.name}</h2>
        <p>{SCHOOL_PROFILE.addressLine}</p>
        <p className="auth-hero__motto">{SCHOOL_PROFILE.motto}</p>
        <p>{SCHOOL_PROFILE.mottoMeaning}</p>
      </aside>
      <section className="auth-card" aria-labelledby="login-title">
        <p className="eyebrow">Staff portal</p>
        <h1 id="login-title">Sign in</h1>
        <p>Use your school account to open the dashboard.</p>
        {error ? (
          <p role="alert" className="form-field__error">
            {error}
          </p>
        ) : null}
        <form onSubmit={handleSubmit(onSubmit)}>
          <FormField
            id="email"
            label="Email"
            autoComplete="username"
            error={errors.email?.message}
            {...register('email')}
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in' : 'Sign in'}
          </Button>
        </form>
      </section>
    </main>
  );
}
