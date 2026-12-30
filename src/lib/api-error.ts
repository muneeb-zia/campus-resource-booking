import type { ApiErrorBody } from './types';

/** An error answer from the booking API, or a failure to reach it. Used on the server and in the browser. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: NonNullable<ApiErrorBody['error']['details']> = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** Reads the API's error format, and still gives a usable message when the body is something else. */
  static async from(res: Response): Promise<ApiError> {
    const body = (await res.json().catch(() => null)) as Partial<ApiErrorBody> | null;
    const e = body?.error;
    return new ApiError(
      res.status,
      e?.code ?? 'UNKNOWN',
      e?.message ?? `The booking service answered with an error (${res.status}).`,
      e?.details,
    );
  }

  toResponse(): Response {
    const { status, code, message, details } = this;
    return Response.json({ error: { status, code, message, details } } satisfies ApiErrorBody, { status });
  }
}
