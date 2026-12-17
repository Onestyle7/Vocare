'use client';

import { ArrowRight } from 'lucide-react';
import React from 'react';
import { UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CreateProfileFormType, UpdateProfileFormType } from '@/features/profile/profileSchema';

interface StepOneProps {
  form: UseFormReturn<CreateProfileFormType | UpdateProfileFormType>;
  onNext: () => void;
}

export default function StepOne({ form, onNext }: StepOneProps) {
  const validateStep = async () => {
    const result = await form.trigger(['firstName', 'lastName', 'aboutMe'], { shouldFocus: true });
    if (result) onNext();
  };

  return (
    <div className="font-poppins space-y-6">
      <h2 className="text-2xl font-bold">Co chcesz osiągnąć?</h2>
      <p className="text-muted-foreground text-sm">
        Twój cel pomoże doradcy zaproponować ścieżki kariery. Imię i nazwisko są wymagane w profilu
        i mogą trafić do CV.
      </p>

      {/* About Me */}
      <FormField
        control={form.control}
        name="aboutMe"
        render={({ field }) => (
          <FormItem>
            <FormLabel>O mnie i moim celu (opcjonalnie)</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Np. Pracuję w sprzedaży i chcę przejść do analizy danych."
                className="min-h-24"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* First Name */}
      <FormField
        control={form.control}
        name="firstName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Imię</FormLabel>
            <FormControl>
              <Input
                autoComplete="given-name"
                placeholder="Jan"
                {...field}
                className="input-profile"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Last Name */}
      <FormField
        control={form.control}
        name="lastName"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Nazwisko</FormLabel>
            <FormControl>
              <Input
                autoComplete="family-name"
                placeholder="Kowalski"
                {...field}
                className="input-profile font-poppins"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Continue Button */}
      <div className="pt-6">
        <Button
          type="button"
          onClick={validateStep}
          className="font-poppins group h-[46px] w-full rounded-lg bg-violet-700 text-base text-white shadow-[0_2px_4px_rgba(145,94,255,0.5)] hover:bg-violet-800"
        >
          <span className="flex flex-row items-center justify-center">
            Dalej
            <ArrowRight className="ml-2 transition-transform duration-300 group-hover:translate-x-2" />
          </span>
        </Button>
      </div>
    </div>
  );
}
