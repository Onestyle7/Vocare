import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ButtonForm({ className, size = 'form', ...props }: ButtonProps) {
  return <Button {...props} size={size} className={cn('rounded-xl', className)} />;
}
