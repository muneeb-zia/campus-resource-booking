'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/lib/api-error';
import type { Booking, BookingStatus, ResourcePage } from '@/lib/types';
import type { BookingInput } from './schema';

const keys = {
  mine: ['bookings', 'mine'] as const,
  options: ['resources', 'options'] as const,
};

/** A booking shown before the API has confirmed it. */
export type ListedBooking = Booking & { saving?: true };
type Mine = { data: ListedBooking[] };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => {
    throw new ApiError(0, 'NETWORK', 'The site could not be reached. Check your connection and try again.');
  });
  if (!res.ok) throw await ApiError.from(res);
  return res.json() as Promise<T>;
}

const send = <T>(url: string, method: 'POST' | 'PATCH', body: unknown) =>
  request<T>(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export const useMyBookings = () =>
  useQuery({ queryKey: keys.mine, queryFn: () => request<Mine>('/api/bookings/mine'), select: (page) => page.data });

export const useResourceOptions = () =>
  useQuery({ queryKey: keys.options, queryFn: () => request<ResourcePage>('/api/resources'), select: (page) => page.data });

/** Optimistic: the booking is in the list at once, and is taken out again if the API refuses it. */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookingInput) => send<{ data: Booking }>('/api/bookings', 'POST', input),

    onMutate: async (input) => {
      // A refetch already on its way would overwrite the optimistic row.
      await queryClient.cancelQueries({ queryKey: keys.mine });
      const previous = queryClient.getQueryData<Mine>(keys.mine);
      const resource = queryClient.getQueryData<ResourcePage>(keys.options)?.data.find((r) => r.id === input.resourceId);
      const now = new Date().toISOString();
      const optimistic: ListedBooking = {
        ...input,
        id: -Date.now(), // cannot clash with a real id
        resourceName: resource?.name ?? 'Equipment',
        labLocation: resource?.labLocation ?? '',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        student: { id: 0, name: '', username: '' },
        saving: true,
      };
      queryClient.setQueryData<Mine>(keys.mine, (old) => old && { data: [optimistic, ...old.data] });
      return { previous };
    },

    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(keys.mine, context.previous);
    },

    // The server is the source of truth, so both lists are read again after success and after failure.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: keys.mine }),
        queryClient.invalidateQueries({ queryKey: keys.options }),
      ]),
  });
}

export const useChangeStatus = (bookingId: number) =>
  useMutation({
    mutationFn: (status: BookingStatus) => send<{ data: Booking }>(`/api/bookings/${bookingId}/status`, 'PATCH', { status }),
  });
