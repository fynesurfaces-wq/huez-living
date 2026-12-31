/** Error with an HTTP status and a stable machine-readable code. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public code = 'ERROR', public details?: unknown) {
    super(message);
  }
}
