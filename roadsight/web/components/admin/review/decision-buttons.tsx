import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function ValidateButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button className={cn('bg-validate text-on-validate hover:bg-validate/85', className)} {...props} />;
}

export function RejectButton({ className, ...props }: ComponentProps<typeof Button>) {
  return <Button className={cn('bg-reject text-on-reject hover:bg-reject/85', className)} {...props} />;
}
