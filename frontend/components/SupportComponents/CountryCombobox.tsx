'use client';
import { Check, ChevronsUpDown } from 'lucide-react';
import * as React from 'react';
import { Path, PathValue, UseFormReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { FormControl } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { countries } from '@/features/marketing/constants';
import { cn } from '@/lib/utils';

interface CountryComboboxProps<TFieldValues extends Record<string, unknown>> {
  triggerRef?: React.Ref<HTMLButtonElement>;
  form: UseFormReturn<TFieldValues>;
  name: Path<TFieldValues>;
}

export function CountryCombobox<TFieldValues extends Record<string, unknown>>({
  form,
  name,
  triggerRef,
}: CountryComboboxProps<TFieldValues>) {
  const [open, setOpen] = React.useState(false);
  const value = form.watch(name);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild className="h-12">
        <FormControl>
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
          >
            {value
              ? (countries.find((c) => c.value === value)?.label ?? String(value))
              : 'Wybierz kraj...'}
            <ChevronsUpDown className="ml-2 opacity-50" size={18} />
          </Button>
        </FormControl>
      </PopoverTrigger>
      <PopoverContent className="w-[min(300px,calc(100vw-2rem))] p-0">
        <Command>
          <CommandInput placeholder="Wyszukaj kraj..." className="h-9" />
          <CommandList>
            <CommandEmpty>Nie znaleziono kraju.</CommandEmpty>
            <CommandGroup>
              {countries.map((country) => (
                <CommandItem
                  key={country.value}
                  value={country.value}
                  keywords={[country.label]}
                  onSelect={(currentValue) => {
                    form.setValue(
                      name,
                      (currentValue === value ? '' : currentValue) as PathValue<
                        TFieldValues,
                        Path<TFieldValues>
                      >,
                      { shouldDirty: true, shouldValidate: true }
                    );
                    setOpen(false);
                  }}
                >
                  {country.label}
                  <Check
                    className={cn(
                      'ml-auto h-4 w-4',
                      value === country.value ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
