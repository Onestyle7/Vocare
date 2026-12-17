import { ChevronDown } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface CollapsibleButtonProps {
  label: string;
  isCollapsed: boolean;
  toggleCollapse: () => void;
}

export default function CollapsibleButton({
  label,
  isCollapsed,
  toggleCollapse,
}: CollapsibleButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-expanded={!isCollapsed}
      aria-label={`${isCollapsed ? 'Rozwiń' : 'Zwiń'} szczegóły i oferty pracy — ${label}`}
      className="min-h-11 gap-2"
      onClick={toggleCollapse}
    >
      {isCollapsed ? 'Szczegóły i oferty' : 'Zwiń'}
      <ChevronDown
        aria-hidden
        className={cn('motion-safe:transition-transform', !isCollapsed && 'rotate-180')}
      />
    </Button>
  );
}
