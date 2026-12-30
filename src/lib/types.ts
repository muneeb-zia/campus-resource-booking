export type Role = 'student' | 'staff';

export type Resource = {
  id: number;
  name: string;
  description: string;
  labLocation: string;
  totalQuantity: number;
  available: number;
};

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export type Booking = {
  id: number;
  resourceId: number;
  resourceName: string;
  labLocation: string;
  units: number;
  status: BookingStatus;
  createdAt: string;
  updatedAt: string;
  student: { id: number; name: string; username: string };
};

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };
export type ResourcePage = { data: Resource[]; meta: PageMeta };

export type ApiErrorBody = {
  error: { status: number; code: string; message: string; details?: { field?: string; message?: string }[] };
};
