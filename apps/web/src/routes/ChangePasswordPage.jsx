import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useAuth } from '../app/auth-context.jsx';
import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(10, 'Use at least 10 characters.'),
});

export function ChangePasswordPage() {
  const { changePassword, logoutAll } = useAuth();
  const [error, setError] = useState(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (values) => {
    setError(null);
    try {
      await changePassword(values);
    } catch {
      setError('Password could not be changed. Check the current password and strength rules.');
    }
  };

  return (
    <section className="panel">
      <p className="eyebrow">Account security</p>
      <h2>Change password</h2>
      {error ? (
        <p role="alert" className="form-field__error">
          {error}
        </p>
      ) : null}
      <form onSubmit={handleSubmit(onSubmit)}>
        <FormField
          id="currentPassword"
          label="Current password"
          type="password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <FormField
          id="newPassword"
          label="New password"
          type="password"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Changing password' : 'Change password'}
        </Button>
      </form>
      <Button type="button" variant="secondary" onClick={logoutAll}>
        Logout all sessions
      </Button>
    </section>
  );
}
