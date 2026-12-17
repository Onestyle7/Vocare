'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import React from 'react';
import { UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CreateProfileFormType } from '@/features/profile/profileSchema';
import { PersonalityType, personalityTypeLabels } from '@/lib/types/personalityTypes';

interface StepFourProps {
  form: UseFormReturn<CreateProfileFormType>;
  onBack: () => void;
  onNext: () => void;
}

export default function StepFour({ form, onBack, onNext }: StepFourProps) {
  return (
    <div className="font-poppins space-y-6">
      <h2 className="text-2xl font-bold">Co jest dla Ciebie ważne?</h2>
      <p className="text-muted-foreground text-sm">
        Możesz opisać preferowany styl pracy, żeby pomóc doradcy dopasować propozycje. Oba pytania
        możesz pominąć.
      </p>

      {/* Personality Type */}
      <FormField
        control={form.control}
        name="personalityType"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Typ osobowości (opcjonalnie)</FormLabel>
            <Select
              onValueChange={(value) => field.onChange(Number(value))}
              value={field.value != null ? field.value.toString() : ''}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pomiń lub wybierz typ" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {Object.entries(personalityTypeLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {Number(value) === PersonalityType.Unknown ? 'Pomiń to pytanie' : label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Additional Information */}
      <FormField
        control={form.control}
        name="additionalInformation"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Dodatkowe informacje (opcjonalnie)</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Np. Wolę pracę w małym zespole i elastyczne godziny."
                className="min-h-30"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="flex flex-col space-y-4 pt-6">
        <div className="flex flex-row items-center justify-between">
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
            onClick={onNext}
            className="font-poppins group h-[46px] w-[45%] rounded-lg bg-violet-700 text-base text-white shadow-[0_2px_4px_rgba(145,94,255,0.5)] hover:bg-violet-800"
          >
            <span className="flex flex-row items-center justify-center">
              Dalej
              <ArrowRight className="ml-2 transition-transform duration-300 group-hover:translate-x-2" />
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
}
