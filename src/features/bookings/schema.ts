import { z } from 'zod';

/** Catches typing mistakes. Whether enough units are left is decided only by the API (409). */
export const bookingSchema = z.object({
  resourceId: z.coerce.number().int().positive('Choose the equipment you need'),
  units: z
    .string()
    .trim()
    .min(1, 'Enter how many units you need')
    .regex(/^\d+$/, 'Enter a whole number')
    .transform(Number)
    .pipe(z.number().min(1, 'Request at least 1 unit').max(1000, 'Request at most 1000 units')),
});
export type BookingInput = z.output<typeof bookingSchema>;
