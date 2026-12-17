'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';

import { ButtonForm } from '@/components/ui/button-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { forgotPassword } from '@/features/auth/dal/commands';

import { type ForgotPasswordFormType, forgotPasswordSchema } from '../dal/schemas';
import { useRecoveryReady } from './useRecoveryReady';

type Props = { reason?: 'invalid-link' | 'unavailable' };
const linkClass =
  'inline-flex min-h-11 items-center justify-center font-semibold text-violet-700 underline underline-offset-4 dark:text-violet-300';

export function ForgotPasswordForm({ reason }: Props) {
  const ready = useRecoveryReady();

  const [pending, startTransition] = useTransition();
  const lock = useRef(false);
  const [recipient, setRecipient] = useState('');
  const [timer, setTimer] = useState(0);
  const [serverError, setServerError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useForm<ForgotPasswordFormType>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (!timer) return;
    const timeout = setTimeout(() => setTimer(timer - 1), 1000);
    return () => clearTimeout(timeout);
  }, [timer]);

  useEffect(() => {
    if (recipient) heading.current?.focus();
  }, [recipient]);

  const send = ({ email }: ForgotPasswordFormType) => {
    if (lock.current || pending || timer > 0) return;
    lock.current = true;
    setServerError('');
    startTransition(async () => {
      try {
        const [error] = await forgotPassword({ email });
        if (error) {
          setServerError(
            error.type === 'InvalidEmailError'
              ? 'Sprawdź adres e-mail.'
              : 'Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę.'
          );
          return;
        }
        setRecipient(email);
        setTimer(60);
      } catch {
        setServerError('Nie udało się połączyć z serwerem. Spróbuj ponownie za chwilę.');
      } finally {
        lock.current = false;
      }
    });
  };

  return (
    <div className="auth-form font-poppins max-h-none lg:h-auto">
      {recipient ? (
        <>
          <MailCheck aria-hidden className="size-10 text-violet-700 dark:text-violet-300" />
          <h1 className="form-title" ref={heading} tabIndex={-1}>
            Sprawdź pocztę
          </h1>
          <p role="status" className="text-foreground/80 text-sm leading-relaxed wrap-anywhere">
            Jeśli istnieje konto z adresem <strong>{recipient}</strong>, otrzymasz link do zmiany
            hasła. Sprawdź też folder ze spamem.
          </p>
          <ButtonForm
            type="button"
            disabled={pending || timer > 0}
            onClick={() => send({ email: recipient })}
          >
            {pending ? 'Wysyłam…' : timer ? `Wyślij ponownie za ${timer} s` : 'Wyślij ponownie'}
          </ButtonForm>
          <button
            type="button"
            disabled={!ready || pending}
            className={linkClass}
            onClick={() => {
              setRecipient('');
              setTimer(0);
              setServerError('');
              requestAnimationFrame(() => form.setFocus('email'));
            }}
          >
            Zmień adres e-mail
          </button>
        </>
      ) : (
        <>
          <h1 className="form-title">
            {reason === 'invalid-link' ? 'Poproś o nowy link' : 'Zresetuj hasło'}
          </h1>
          {reason === 'unavailable' && (
            <div role="alert" className="bg-card rounded-xl border p-4 text-sm">
              Nie udało się sprawdzić linku. Spróbuj ponownie lub poproś o nową wiadomość.
              <a href="/reset-password" className={linkClass + ' w-full'}>
                Sprawdź link ponownie
              </a>
            </div>
          )}
          <p className="text-foreground/80 text-sm leading-relaxed">
            {reason === 'invalid-link' && (
              <strong className="text-foreground mb-1 block">
                Link jest nieprawidłowy lub wygasł.
              </strong>
            )}
            Wpisz adres e-mail użyty przy rejestracji. Wyślemy na niego link do zmiany hasła.
          </p>
          <Form {...form}>
            <form method="post" noValidate onSubmit={form.handleSubmit(send)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Adres e-mail</FormLabel>
                    <FormControl>
                      <Input
                        className="input-profile"
                        type="email"
                        autoComplete="email"
                        placeholder="jan@example.com"
                        disabled={!ready}
                        readOnly={pending}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <ButtonForm
                type="submit"
                className="w-full bg-[#6741ca] text-white hover:bg-[#5733b9]"
                disabled={!ready || pending}
              >
                {pending ? 'Wysyłam…' : reason ? 'Wyślij nowy link' : 'Wyślij link do zmiany hasła'}{' '}
                <ArrowRight aria-hidden />
              </ButtonForm>
            </form>
          </Form>
        </>
      )}
      {serverError && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {serverError}
        </p>
      )}
      <Link href="/sign-in" className={linkClass}>
        Wróć do logowania
      </Link>
    </div>
  );
}
