'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { ButtonForm } from '@/components/ui/button-form';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { resetPassword } from '@/features/auth/dal/commands';

import { type ResetPasswordFormType, resetPasswordSchema } from '../dal/schemas';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { useRecoveryReady } from './useRecoveryReady';

const fields = [
  ['newPassword', 'Nowe hasło'],
  ['confirmPassword', 'Powtórz nowe hasło'],
] as const;

export function ResetPasswordForm({ email }: { email: string }) {
  const [pending, startTransition] = useTransition();
  const [visible, setVisible] = useState({ newPassword: false, confirmPassword: false });
  const [expired, setExpired] = useState(false);
  const [serverError, setServerError] = useState('');
  const ready = useRecoveryReady();

  const form = useForm<ResetPasswordFormType>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  if (expired) return <ForgotPasswordForm reason="invalid-link" />;

  const onSubmit = (values: ResetPasswordFormType) => {
    if (pending) return;
    setServerError('');
    startTransition(async () => {
      try {
        const [error] = await resetPassword(values);
        if (error?.type === 'InvalidResetToken' || error?.type === 'ExpiredResetToken') {
          form.reset();
          setExpired(true);
          return;
        }
        if (error?.type === 'WeakPassword') {
          form.setError(
            'newPassword',
            { message: 'Wybierz inne hasło zgodne z wymaganiami.' },
            { shouldFocus: true }
          );
          return;
        }
        if (error) {
          setServerError('Nie udało się zmienić hasła. Spróbuj ponownie za chwilę.');
          return;
        }
      } catch (error) {
        unstable_rethrow(error);
        setServerError(
          'Nie udało się potwierdzić zmiany hasła. Spróbuj się zalogować lub poproś o nowy link.'
        );
      }
    });
  };

  return (
    <Form {...form}>
      <form
        method="post"
        noValidate
        onSubmit={form.handleSubmit(onSubmit)}
        className="auth-form font-poppins max-h-none lg:h-auto"
      >
        <h1 className="form-title">Ustaw nowe hasło</h1>
        <p className="text-foreground/80 text-sm wrap-anywhere">
          Zmieniasz hasło do konta <strong>{email}</strong>.
        </p>
        {fields.map(([name, label]) => (
          <FormField
            key={name}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>{label}</FormLabel>
                <div className="relative">
                  <FormControl>
                    <Input
                      type={visible[name] ? 'text' : 'password'}
                      disabled={!ready}
                      readOnly={pending}
                      className="input-profile pr-12"
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <button
                    type="button"
                    className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-violet-500"
                    disabled={!ready}
                    aria-label={`${visible[name] ? 'Ukryj' : 'Pokaż'} ${name === 'newPassword' ? 'nowe hasło' : 'powtórzone hasło'}`}
                    onClick={() =>
                      setVisible((current) => ({ ...current, [name]: !current[name] }))
                    }
                  >
                    {visible[name] ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {name === 'newPassword' && (
                  <FormDescription className="text-foreground/75">
                    Użyj co najmniej 6 znaków, w tym małej i wielkiej litery, cyfry oraz znaku
                    specjalnego.
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
        ))}
        {serverError && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {serverError}{' '}
            <Link className="underline" href="/forgot-password">
              Poproś o nowy link
            </Link>
          </p>
        )}
        <ButtonForm
          type="submit"
          className="w-full bg-[#6741ca] text-white hover:bg-[#5733b9]"
          disabled={!ready || pending}
        >
          {pending ? 'Zapisuję…' : 'Zapisz nowe hasło'} <ArrowRight aria-hidden />
        </ButtonForm>
        <Link
          href="/sign-in"
          className="inline-flex min-h-11 items-center justify-center font-semibold text-violet-700 underline underline-offset-4 dark:text-violet-300"
        >
          Wróć do logowania
        </Link>
      </form>
    </Form>
  );
}
