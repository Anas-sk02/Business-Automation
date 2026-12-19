import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js Edge Middleware:
 * 1. Refreshes the user's Supabase session cookie on every incoming request.
 * 2. Public pages: / (Landing Page), /landing, /login, /signup, /forgot-password, /reset-password, /auth/callback.
 * 3. Enforces route protection: unauthenticated requests to protected dashboard routes are redirected to /login.
 * 4. Prevents authenticated users from accessing /login or /signup (redirects to /today).
 */
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const pathname = request.nextUrl.pathname;
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password");
  const isResetPasswordPage = pathname.startsWith("/reset-password");
  const isAuthCallback = pathname.startsWith("/auth/callback");
  const isLandingPage = pathname === "/" || pathname === "/landing";

  // Allow auth callbacks and password reset completion page without bouncing to /today
  if (isAuthCallback || isResetPasswordPage) {
    return response;
  }

  // Fast-path: if no Supabase auth cookies exist, skip remote getUser() round-trip
  const hasAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));

  if (!hasAuthCookie) {
    if (!isAuthPage && !isLandingPage) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      redirectUrl.searchParams.set("redirectedFrom", pathname);
      return NextResponse.redirect(redirectUrl);
    }
    return response;
  }

  // Refresh auth token via getUser() when session cookies are present
  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data) {
      user = data.user;
    }
  } catch {
    user = null;
  }

  // Unauthenticated users trying to access protected dashboard pages -> /login
  if (!user && !isAuthPage && !isLandingPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirectedFrom", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Authenticated users trying to access login/signup -> /today
  if (user && isAuthPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/today";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - static file extensions (svg, png, jpg, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
