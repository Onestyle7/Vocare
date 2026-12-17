'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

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
import OAuthButton from '@/features/auth/components/OAuthButton';
import { OAuthSignIn, signIn } from '@/features/auth/dal/commands';
import { google } from '@/features/marketing/constants';

import { SignInFormType, signInSchema } from '../dal/schemas';
import { useRegistrationEmail } from './RegistrationEmailProvider';

export function SignInFrom({ reason, callbackUrl }: { reason?: string; callbackUrl?: string }) {
  const [isLoginPending, startTransition] = useTransition();
  const router = useRouter();

  const resolver = zodResolver(signInSchema);
  const form = useForm<SignInFormType>({
    resolver,
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const registrationEmail = useRegistrationEmail();
  const [justRegistered, setJustRegistered] = useState(false);
  const { getValues, setValue } = form;
  useEffect(() => {
    if (!registrationEmail?.current) return;
    if (!getValues('email')) setValue('email', registrationEmail.current);
    setJustRegistered(true);
    registrationEmail.current = null;
  }, [getValues, registrationEmail, setValue]);

  const handleGoogleSignIn = async () => {
    startTransition(async () => {
      await OAuthSignIn('google', callbackUrl);
    });
  };

  const handleSignIn = async (formValues: SignInFormType) => {
    startTransition(async () => {
      const [error] = await signIn(formValues);
      if (error) {
        switch (error.type) {
          case 'InvalidCredentials': {
            form.setError('email', { type: 'manual' });
            form.setError('password', { type: 'manual', message: error.message });
          }
        }
        toast.error(error.message, { position: 'top-center' });
        return;
      }

      router.push(callbackUrl ? callbackUrl : '/dashboard');
    });
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(handleSignIn)}
        className="auth-form font-poppins"
      >
        <h1 className="form-title">Zaloguj się</h1>
        {justRegistered && (
          <p role="status" className="text-foreground/80 text-sm">
            Konto utworzone. Zaloguj się hasłem podanym przy rejestracji, aby kontynuować.
          </p>
        )}
        {reason === 'password-changed' ? (
          <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">
            Hasło zostało zmienione. Zaloguj się nowym hasłem.
          </p>
        ) : (
          reason && (
            <p role="status" className="text-red-700 dark:text-red-300">
              {reason}
            </p>
          )
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adres e-mail</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="username"
                  placeholder="jan@example.com"
                  {...field}
                  className="input-profile"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Hasło</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Hasło"
                  {...field}
                  className="input-profile"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <ButtonForm
          type="submit"
          disabled={isLoginPending}
          className="group bg-[#6741ca] text-base text-white hover:bg-[#5733b9]"
        >
          Zaloguj
          <span className="arrow-animation">
            <ArrowRight />
          </span>
          {isLoginPending && (
            <Image
              src="/svg/loader.svg"
              alt=""
              width={24}
              height={24}
              className="ml-2 motion-safe:animate-spin"
            />
          )}
        </ButtonForm>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex items-center">
            <p>Nie masz konta?</p>
            <Link
              href={
                callbackUrl ? `/sign-up?callbackUrl=${encodeURIComponent(callbackUrl)}` : '/sign-up'
              }
              className="relative ml-2 font-semibold text-violet-700 transition duration-300 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-[#915EFF] after:transition-all after:duration-300 after:content-[''] hover:after:w-full dark:text-violet-300"
            >
              Utwórz konto
            </Link>
          </div>

          <Link
            href="/forgot-password"
            className="text-foreground/75 relative font-medium transition duration-300 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-gray-500 after:transition-all after:duration-300 after:content-[''] hover:after:w-full"
          >
            Nie pamiętasz hasła?
          </Link>
        </div>
        <div className="flex w-full flex-col items-center justify-center gap-4 text-sm text-gray-400">
          <div className="flex w-full items-center">
            <div className="h-[0.5px] w-full bg-gray-500/80" />
            <span className="text-foreground/75 mx-4 whitespace-nowrap">
              lub zaloguj się za pomocą
            </span>
            <div className="h-[0.5px] w-full bg-gray-500/80" />
          </div>

          <div className="flex w-full flex-row items-center justify-center gap-2">
            <OAuthButton
              icon={google}
              label="Zaloguj się przez Google"
              onClick={handleGoogleSignIn}
            />
          </div>
          <p className="text-foreground/75 text-center text-xs leading-normal">
            Tworząc konto przez Google, akceptujesz{' '}
            <Link href="/terms-of-service" className="underline hover:text-[#915EFF]">
              Regulamin
            </Link>{' '}
            i oświadczasz, że masz ukończone 16 lat. Zasady przetwarzania danych opisuje{' '}
            <Link href="/privacy-policy" className="underline hover:text-[#915EFF]">
              Polityka Prywatności
            </Link>
            .
          </p>
        </div>
      </form>
    </Form>
  );
}
