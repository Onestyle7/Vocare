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

export function SignUpForm({ callbackUrl }: { callbackUrl?: string } = {}) {
  const [isRegisterPending, startTransition] = useTransition();
  const router = useRouter();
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
      toast.success(getRegistrationToastMessage(data.welcomeBonus, data.consentDiscount));
      router.push(signInHref);
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSignUp)} className="auth-form font-poppins">
        <h1 className="form-title">Zarejestruj się</h1>
        {/* Arriving from a protected page: may be a returning user whose session expired before
            vc_session existed, so offer sign-in up front instead of only below the form */}
        {callbackUrl && (
          <p className="text-muted-foreground text-sm">
            Masz już konto?{' '}
            <Link href={signInHref} className="font-semibold text-[#915EFF]">
              Zaloguj się
            </Link>
          </p>
        )}

        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Imię i nazwisko</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} className="input-profile" />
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
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="johndoe@gmail.com" {...field} className="input-profile" />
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
                <Input type="password" placeholder="Hasło" {...field} className="input-profile" />
              </FormControl>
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
                  placeholder="Potwierdź hasło"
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
          disabled={isRegisterPending}
          className="group form-button dark:text-[#0a0a0a]"
        >
          Dołącz do Vocare
          <span className="arrow-animation">
            <ArrowRight />
          </span>
          {isRegisterPending && (
            <Image
              src="/svg/loader.svg"
              alt="loader"
              width={24}
              height={24}
              className="ml-2 animate-spin"
            />
          )}
        </ButtonForm>

        <div className="mt-4 flex flex-col gap-4">
          <div className="flex items-center">
            <p>Masz już konto?</p>
            <Link
              href={signInHref}
              className="relative ml-2 font-semibold text-[#915EFF] transition duration-300 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-0 after:bg-[#915EFF] after:transition-all after:duration-300 after:content-[''] hover:after:w-full"
            >
              Zaloguj się
            </Link>
          </div>

          <FormField
            control={form.control}
            name="acceptTermsAndConditions"
            render={({ field }) => (
              <FormItem className="w-full space-y-2 rounded-lg border border-transparent transition-colors">
                <div className="flex items-start gap-3">
                  <FormControl>
                    <Checkbox
                      id="acceptTermsAndConditions"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  </FormControl>
                  <div className="space-y-2 text-sm leading-snug">
                    <FormLabel
                      htmlFor="acceptTermsAndConditions"
                      className="text-foreground block leading-snug font-medium"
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
                      id="acceptMarketingConsent"
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                    />
                  </FormControl>
                  <div className="space-y-2 text-sm leading-snug">
                    <FormLabel
                      htmlFor="acceptMarketingConsent"
                      className="text-foreground leading-snug font-medium"
                    >
                      Wyrażam zgodę na otrzymywanie od Vocare informacji o nowościach i ofertach na
                      podany adres e-mail. Zgodę mogę wycofać w każdej chwili.
                    </FormLabel>
                    <p className="text-xs font-medium text-[#915EFF]">
                      W podziękowaniu za zgodę otrzymasz {CONSENT_DISCOUNT_OFFER}.
                    </p>
                  </div>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </form>
    </Form>
  );
}
