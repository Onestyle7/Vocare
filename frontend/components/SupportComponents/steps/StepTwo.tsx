'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import React from 'react';
import { UseFormReturn } from 'react-hook-form';

import { CountryCombobox } from '@/components/SupportComponents/CountryCombobox';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CreateProfileFormType, UpdateProfileFormType } from '@/features/profile/profileSchema';

interface StepTwoProps {
  form: UseFormReturn<CreateProfileFormType | UpdateProfileFormType>;
  onNext: () => void;
  onBack: () => void;
}

export default function StepTwo({ form, onNext, onBack }: StepTwoProps) {
  const validateStep = async () => {
    const result = await form.trigger(['country', 'address', 'phoneNumber'], { shouldFocus: true });
    if (result) onNext();
  };

  return (
    <div className="font-poppins flex flex-col justify-center space-y-6">
      <h2 className="text-2xl font-bold">Gdzie mieszkasz?</h2>
      <p className="text-muted-foreground text-sm">
        Kraj pomaga dopasować analizę rynku. Możesz pominąć miejscowość i telefon, a później dodać
        je w kreatorze CV.
      </p>

      {/* Country */}
      <FormField
        control={form.control}
        name="country"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Kraj</FormLabel>
            <CountryCombobox triggerRef={field.ref} form={form} name="country" />
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Address */}
      <FormField
        control={form.control}
        name="address"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Miejscowość lub adres (opcjonalnie)</FormLabel>
            <FormControl>
              <Input
                placeholder="Warszawa"
                autoComplete="address-level2"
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
        name="phoneNumber"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Numer telefonu (opcjonalnie)</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ''}
                onChange={(event) => {
                  field.onChange(event);
                  if (form.getFieldState('phoneNumber').error) void form.trigger('phoneNumber');
                }}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                className="input-profile"
                placeholder="+48 123 456 789"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between space-x-2 pt-6">
        <Button
          type="button"
          onClick={onBack}
          className="font-poppins group h-[46px] w-[45%] rounded-lg bg-violet-700 text-base text-white shadow-[0_2px_4px_rgba(145,94,255,0.5)] hover:bg-violet-800"
        >
          <span className="flex flex-row items-center justify-center">
            <ArrowLeft className="mr-2 transition-transform duration-300 group-hover:-translate-x-2" />
            Powrót
          </span>
        </Button>
        <Button
          type="button"
          onClick={validateStep}
          className="font-poppins group h-[46px] w-[45%] rounded-lg bg-violet-700 text-base text-white shadow-[0_2px_4px_rgba(145,94,255,0.5)] hover:bg-violet-800"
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
