'use client';

import { useState } from 'react';
import { Form, type FormState } from 'informed';
import Input from '@/src/components/Input';
import { isRequired, invalidEmail } from '@/src/utilities/formValidations';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CommandLineIcon } from '@heroicons/react/24/outline';
import { getClientAuth } from '@/src/firebase/firebase';
import styles from './admin.module.css';

export default function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit({ values }: FormState) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await signInWithEmailAndPassword(
        getClientAuth(),
        String(values.email).trim(),
        String(values.password),
      );
      if ((await result.user.getIdTokenResult(true)).claims.admin !== true) {
        setError('Tu cuenta no tiene permiso de administrador.');
        return;
      }
      router.replace('/dashboard');
    } catch {
      setError('No se pudo iniciar sesión. Comprueba tus datos y la configuración de Firebase.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className={styles.center}>
      <Form onSubmit={submit} className={styles.form} noValidate>
        <span className={styles.loginMark}>
          <CommandLineIcon aria-hidden="true" />
        </span>
        <span className={styles.eyebrow}>Ingenix · Administración</span>
        <h1>Acceso a Ingenix</h1>
        <p>Solo cuentas autorizadas. No hay registro público.</p>
        <Input
          identifier="email"
          label="Correo"
          type="email"
          autoComplete="username"
          required
          disabled={busy}
          validate={(value) => isRequired(value) || invalidEmail(value)}
        />
        <Input
          identifier="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          disabled={busy}
          validate={isRequired}
        />
        {error && <p role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Verificando…' : 'Iniciar sesión'}</button>
        <Link href="/">Volver al sitio</Link>
      </Form>
    </main>
  );
}
