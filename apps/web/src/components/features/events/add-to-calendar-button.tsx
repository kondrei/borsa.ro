'use client';

import { CalendarPlus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { buildEventIcsContent, type EventIcsPayload } from '@/lib/events/ics';

export interface AddToCalendarButtonProps {
  event: EventIcsPayload;
  label: string;
}

export function AddToCalendarButton({
  event,
  label,
}: Readonly<AddToCalendarButtonProps>): ReactNode {
  function handleDownload(): void {
    const icsText = buildEventIcsContent(event);
    const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = `${event.slug}.ics`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  }

  return (
    <Button
      type="button"
      variant="glass"
      size="sm"
      onClick={handleDownload}
      data-testid="add-to-calendar-button"
    >
      <CalendarPlus className="h-4 w-4 text-[var(--accent-alpine)]" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
