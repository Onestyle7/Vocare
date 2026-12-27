'use client';

import { format, isValid, parseISO } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { pl } from 'react-day-picker/locale/pl';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

import { FIELD_CLASS } from './styles';

type DateFieldProps = {
  id: string;
  /** yyyy-MM-dd albo pusty napis */
  value?: string;
  onChange: (value: string) => void;
  /** Najwcześniejsza data do wyboru, yyyy-MM-dd */
  min?: string;
  clearable?: boolean;
  disabled?: boolean;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
};

const FIRST_MONTH = new Date(1950, 0);
const YEARS_AHEAD = 10;

// parseISO czyta samą datę jako lokalną, więc dzień nie przesuwa się o strefę czasową
const parseDate = (value?: string) => {
  const date = parseISO(value ?? '');
  return isValid(date) ? date : undefined;
};

/** Pole daty z kalendarzem w okienku. */
export function DateField({
  value,
  onChange,
  min,
  clearable = false,
  'aria-describedby': describedBy,
  ...triggerProps
}: DateFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const valueId = useId();
  const selected = parseDate(value);
  const minDate = parseDate(min);

  const select = (date?: Date) => {
    onChange(date ? format(date, 'yyyy-MM-dd') : '');
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          {...triggerProps}
          aria-describedby={cn(valueId, describedBy)}
          className={cn(
            FIELD_CLASS,
            'flex h-[46px] w-full min-w-0 cursor-pointer items-center justify-between gap-2 px-4 text-left text-base shadow-xs transition-[color,box-shadow] outline-none disabled:cursor-not-allowed disabled:opacity-50'
          )}
        >
          <span id={valueId} className={cn('truncate', !selected && 'text-muted-foreground')}>
            {selected ? format(selected, 'd MMM yyyy', { locale: pl }) : 'Wybierz datę'}
          </span>
          <CalendarIcon
            aria-hidden="true"
            className="text-dashboard-secondary-foreground size-4 shrink-0"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Wybór daty"
        className="bg-dashboard-accent text-dashboard-primary-foreground w-auto rounded-xl border-white/10 p-0 [--accent:rgb(255_255_255/0.1)] [--popover:#212225] [--primary-foreground:#fff] [--primary:#6466E6]"
      >
        <Calendar
          mode="single"
          autoFocus
          locale={pl}
          captionLayout="dropdown"
          formatters={{
            formatMonthDropdown: (date) => format(date, 'LLL', { locale: pl }),
          }}
          selected={selected}
          onSelect={(date) => select(date ?? selected)}
          defaultMonth={selected ?? minDate}
          startMonth={FIRST_MONTH}
          endMonth={new Date(new Date().getFullYear() + YEARS_AHEAD, 11)}
          disabled={minDate && { before: minDate }}
        />
        {clearable && selected && (
          <div className="border-t border-white/10 p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => select()}
            >
              Wyczyść datę
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
