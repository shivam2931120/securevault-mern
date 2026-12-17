// Only requests from the current authentication lifecycle may expire it.
let lifecycle = 0;
export function invalidateApiRequests() {
  lifecycle++;
}
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    signal?: AbortSignal;
    notify401?: boolean;
    expectedUserId?: string;
  } = {},
): Promise<T> {
  const expectedLifecycle = lifecycle;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      credentials: "same-origin",
      headers: {
        ...(options.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(options.expectedUserId
          ? { "X-Vault-User": options.expectedUserId }
          : {}),
      },
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new ApiError(
      0,
      "Connection failed. Check your connection and retry.",
    );
  }
  if (response.status === 204) return undefined as T;
  const json = await response.json();
  if (!response.ok) {
    if (
      expectedLifecycle === lifecycle &&
      response.status === 401 &&
      path !== "/auth/login" &&
      options.notify401 !== false
    )
      window.dispatchEvent(new Event("session-expired"));
    throw new ApiError(
      response.status,
      json.error?.message ?? "Request failed.",
      json.error?.fields,
    );
  }
  return json.data as T;
}
