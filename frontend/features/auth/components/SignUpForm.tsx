'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { ButtonForm } from '@/components/ui/button-form';
import { Checkbox } from '@/components/ui/checkbox';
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
import { register } from '@/features/auth/dal/commands';
import { CONSENT_DISCOUNT_OFFER } from '@/features/billing/constants';
import { getRegistrationToastMessage } from '@/features/marketing/utils/welcomeBonus';
import { trackEvent } from '@/lib/utils/tracking';

import { SignUpFormType, signUpSchema } from '../dal/schemas';
import { useRegistrationEmail } from './RegistrationEmailProvider';

export function SignUpForm({ callbackUrl }: { callbackUrl?: string } = {}) {
  const [isRegisterPending, startTransition] = useTransition();
  const router = useRouter();
  const registrationEmail = useRegistrationEmail();
  // Keeps the tool the visitor came for, so signing in after registration lands them there
  const signInHref = callbackUrl
    ? `/sign-in?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : '/sign-in';

  const resolver = zodResolver(signUpSchema);
  const form = useForm<SignUpFormType>({
    resolver,
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptMarketingConsent: false,
      acceptTermsAndConditions: false,
    },
  });

  const handleSignUp = async (formValues: SignUpFormType) => {
    startTransition(async () => {
      const [error, data] = await register(formValues);

      if (error) {
        toast.error(error.message, { position: 'top-center' });
        return;
      }

      trackEvent('CompleteRegistration', { method: 'email' });
      if (registrationEmail) registrationEmail.current = formValues.email;
      if (data.welcomeBonus || data.consentDiscount) {
        toast.success(getRegistrationToastMessage(data.welcomeBonus, data.consentDiscount));
      }
      router.push(signInHref);
    });
  };

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(handleSignUp)}
        className="auth-form font-poppins max-h-none space-y-5 lg:h-auto lg:space-y-5"
      >
        <h1 className="form-title">Zarejestruj się</h1>
        <p className="text-foreground/80 text-sm">
          Masz już konto?{' '}
          <Link
            href={signInHref}
            className="font-semibold text-violet-700 underline underline-offset-4 dark:text-violet-300"
          >
            Zaloguj się
          </Link>
        </p>

        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Imię i nazwisko</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  placeholder="Jan Kowalski"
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
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Adres e-mail</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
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
                  autoComplete="new-password"
                  placeholder="Hasło"
                  {...field}
                  className="input-profile"
                />
              </FormControl>
              <FormDescription className="text-foreground/75 text-sm">
                Użyj co najmniej 6 znaków, w tym małej i wielkiej litery, cyfry oraz znaku
                specjalnego.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Potwierdź hasło</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Potwierdź hasło"
                  {...field}
                  className="input-profile"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="acceptTermsAndConditions"
            render={({ field }) => (
              <FormItem className="w-full space-y-2 rounded-lg border border-transparent transition-colors">
                <div className="flex items-start gap-3">
                  <FormControl>
                    <Checkbox
                      className="border-foreground/50 size-5"
                      ref={field.ref}
                      aria-required="true"
                      id="acceptTermsAndConditions"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  </FormControl>
                  <div className="space-y-2 text-sm leading-snug">
                    <FormLabel
                      htmlFor="acceptTermsAndConditions"
                      className="text-foreground block leading-relaxed font-normal"
                    >
                      Akceptuję{' '}
                      <Link href="/terms-of-service" className="underline hover:text-[#915EFF]">
                        regulamin
                      </Link>{' '}
                      i oświadczam, że mam ukończone 16 lat. Zapoznałem/am się z{' '}
                      <Link href="/privacy-policy" className="underline hover:text-[#915EFF]">
                        polityką prywatności
                      </Link>
                      .
                    </FormLabel>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="acceptMarketingConsent"
            render={({ field }) => (
              <FormItem className="w-full space-y-2 rounded-lg border border-transparent transition-colors">
                <div className="flex items-start gap-3">
                  <FormControl>
                    <Checkbox
                      className="border-foreground/50 size-5"
                      ref={field.ref}
                      id="acceptMarketingConsent"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  </FormControl>
                  <div className="space-y-2 text-sm leading-snug">
                    <FormLabel
                      htmlFor="acceptMarketingConsent"
                      className="text-foreground block leading-relaxed font-normal"
                    >
                      <span className="font-semibold">Opcjonalnie. </span>
                      Wyrażam zgodę na otrzymywanie od Vocare informacji o nowościach i ofertach na
                      podany adres e-mail. Zgodę mogę wycofać w każdej chwili.
                    </FormLabel>
                    <p className="text-xs font-medium text-violet-800 dark:text-violet-300">
                      W podziękowaniu za zgodę otrzymasz {CONSENT_DISCOUNT_OFFER}.
                    </p>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <ButtonForm
          type="submit"
          disabled={isRegisterPending}
          className="group bg-[#6741ca] text-base text-white hover:bg-[#5733b9]"
        >
          {isRegisterPending ? 'Tworzę konto…' : 'Utwórz konto'}
          <span className="arrow-animation">
            <ArrowRight />
          </span>
          {isRegisterPending && (
            <Image
              src="/svg/loader.svg"
              alt=""
              width={24}
              height={24}
              className="ml-2 motion-safe:animate-spin"
            />
          )}
        </ButtonForm>
      </form>
    </Form>
  );
}
