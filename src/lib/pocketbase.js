import PocketBase from "pocketbase";

export const POCKETBASE_URL =
  process.env.POCKETBASE_URL ||
  process.env.NEXT_PUBLIC_POCKETBASE_URL ||
  "http://127.0.0.1:8090";

export const PB_AUTH_COOKIE = "pb_auth";
export const PROJECTS_COLLECTION = "projects";
export const BOOKINGS_COLLECTION = "bookings";

/**
 * Create a fresh per-request PocketBase client so auth state is never shared
 * across concurrent Next.js requests.
 */
export function createPocketBase() {
  const pb = new PocketBase(POCKETBASE_URL);
  pb.autoCancellation(false);
  return pb;
}

/**
 * Load and verify an admin (`_superusers`) session from the incoming request cookie.
 * Returns null if the cookie is missing, invalid, or PocketBase cannot verify it.
 */
export async function getAuthenticatedAdminPB(request) {
  const cookieHeader = request?.headers?.get("cookie") || "";
  if (!cookieHeader) {
    return null;
  }

  const pb = createPocketBase();
  pb.authStore.loadFromCookie(cookieHeader, PB_AUTH_COOKIE);

  if (!pb.authStore.isValid) {
    return null;
  }

  try {
    await pb.collection("_superusers").authRefresh();
    return pb;
  } catch {
    pb.authStore.clear();
    return null;
  }
}

/**
 * Return a PocketBase client for server-side writes. If service superuser
 * credentials are configured, authenticate with them; otherwise rely on the
 * collection's API rules.
 */

export async function getServicePocketBase() {
  const email = process.env.POCKETBASE_ADMIN_EMAIL;
  const password = process.env.POCKETBASE_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "PocketBase admin credentials are missing. Check your environment variables."
    );
  }

  const pb = createPocketBase();

  await pb.collection("_superusers").authWithPassword(email, password);

  return pb;
}
/**
 * Serialize the PocketBase auth store into an HttpOnly Set-Cookie header string.
 */
export function serializeAuthCookie(pb) {
  return pb.authStore.exportToCookie(
    {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: process.env.NODE_ENV === "production",
    },
    PB_AUTH_COOKIE
  );
}

/**
 * Build an expired Set-Cookie header string to clear the PocketBase session cookie.
 */
export function clearAuthCookieHeader() {
  const securePart = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${PB_AUTH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${securePart}`;
}

/**
 * Extract a clean error message and HTTP status from a PocketBase ClientResponseError.
 */
export function getPocketBaseError(error, fallbackMessage = "PocketBase request failed.") {
  const status = typeof error?.status === "number" && error.status > 0 ? error.status : 500;
  const isConnectionError =
    status === 0 ||
    error?.originalError?.code === "ECONNREFUSED" ||
    error?.message?.includes("Failed to connect") ||
    error?.message?.includes("fetch failed");

  if (isConnectionError) {
    return {
      status: 503,
      message: `Unable to reach PocketBase at ${POCKETBASE_URL}. Make sure your PocketBase server is running.`,
    };
  }

  return {
    status,
    message: error?.response?.message || error?.message || fallbackMessage,
  };
}
