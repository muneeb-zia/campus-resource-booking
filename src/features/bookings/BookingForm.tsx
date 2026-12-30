'use client';

import { useState, type FormEvent } from 'react';
import Notice from '@/components/Notice';
import { plural } from '@/lib/format';
import { useCreateBooking, useResourceOptions } from './hooks';
import { bookingSchema } from './schema';

type FieldErrors = { resourceId?: string; units?: string };

export default function BookingForm({ initialResourceId = '' }: { initialResourceId?: string }) {
  const options = useResourceOptions();
  const booking = useCreateBooking();
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [units, setUnits] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  // An id from the URL that matches nothing counts as no choice.
  const chosen = options.data?.find((r) => String(r.id) === resourceId);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    booking.reset();
    const input = bookingSchema.safeParse({ resourceId: chosen?.id ?? 0, units });
    if (!input.success) {
      const found: FieldErrors = {};
      for (const issue of input.error.issues) found[issue.path[0] as keyof FieldErrors] ??= issue.message;
      setErrors(found);
      return;
    }
    setErrors({});
    booking.mutate(input.data, { onSuccess: () => setUnits('') });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="resourceId" className="text-sm font-medium">
          Equipment
        </label>
        <select
          id="resourceId"
          value={chosen ? resourceId : ''}
          onChange={(e) => setResourceId(e.target.value)}
          disabled={!options.data}
          aria-invalid={!!errors.resourceId}
          aria-describedby="resourceId-note"
          className="field"
        >
          <option value="">{options.isPending ? 'Loading equipment…' : 'Choose equipment'}</option>
          {options.data?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({r.available} free)
            </option>
          ))}
        </select>
        <div id="resourceId-note" className="text-sm text-danger">
          {errors.resourceId && <p role="alert">{errors.resourceId}</p>}
          {options.isError && (
            <p role="alert">
              The equipment list could not be loaded.{' '}
              <button type="button" onClick={() => options.refetch()} className="cursor-pointer font-medium underline">
                Try again
              </button>
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="units" className="text-sm font-medium">
          Units
        </label>
        <input
          id="units"
          inputMode="numeric"
          autoComplete="off"
          value={units}
          onChange={(e) => setUnits(e.target.value)}
          aria-invalid={!!errors.units}
          aria-describedby="units-note"
          className="field"
        />
        <div id="units-note" className="text-sm text-danger">
          {errors.units && <p role="alert">{errors.units}</p>}
        </div>
      </div>

      <button type="submit" disabled={booking.isPending} className="btn btn-primary w-full">
        {booking.isPending ? 'Sending request…' : 'Request loan'}
      </button>

      {booking.isError && (
        <Notice tone="danger" title={booking.error.message}>
          <p>Your request was not saved.</p>
        </Notice>
      )}
      {booking.isSuccess && (
        <Notice tone="success" title="Loan requested">
          <p>
            {plural(booking.data.data.units, 'unit')} of {booking.data.data.resourceName}. Lab staff will confirm it.
          </p>
        </Notice>
      )}
    </form>
  );
}
