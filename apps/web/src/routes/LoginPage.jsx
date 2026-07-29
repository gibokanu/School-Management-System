import { useForm } from 'react-hook-form';

import { Button } from '../components/Button.jsx';
import { FormField } from '../components/FormField.jsx';

export function LoginPage() {
  const { register, handleSubmit } = useForm();

  return (
    <main className="centered-page">
      <section className="auth-card" aria-labelledby="login-title">
        <p className="eyebrow">School administration portal</p>
        <h1 id="login-title">Sign in</h1>
        <p>Login integration will be implemented in the authentication milestone.</p>
        <form onSubmit={handleSubmit(() => undefined)}>
          <FormField id="email" label="Email or phone" autoComplete="username" {...register('email')} />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            {...register('password')}
          />
          <Button type="submit">Sign in placeholder</Button>
        </form>
      </section>
    </main>
  );
}
