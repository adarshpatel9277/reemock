import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import { verifySameOrigin } from '@/lib/security';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_EXEMPT_PREFIXES = ['/api/razorpay/webhook'];

const PROTECTED_PREFIXES = [
  '/dashboard',
  '/profile',
  '/analytics',
  '/test',
  '/result',
  '/bookmarks',
  '/mistakes',
  '/memory-rescue',
  '/battle',
  '/refer',
  '/invoice',
  '/admin',
];

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Skip middleware auth overhead on RSC/segment prefetches and static asset requests
  if (
    request.headers.get('next-router-prefetch') ||
    request.headers.get('next-router-segment-prefetch') ||
    request.headers.get('x-middleware-prefetch') ||
    request.headers.get('purpose') === 'prefetch' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/_next') ||
    /\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|mjs|woff2?|json|xml|txt|map)$/i.test(
      pathname
    )
  ) {
    return NextResponse.next({ request });
  }

  if (
    pathname.startsWith('/api/') &&
    STATE_CHANGING_METHODS.has(request.method) &&
    !CSRF_EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    if (!verifySameOrigin(request)) {
      return NextResponse.json(
        { error: 'Cross-site request blocked.' },
        { status: 403 }
      );
    }
    return NextResponse.next({ request });
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/analytics/:path*',
    '/test/:path*',
    '/result/:path*',
    '/bookmarks/:path*',
    '/mistakes/:path*',
    '/memory-rescue/:path*',
    '/battle/:path*',
    '/refer/:path*',
    '/invoice/:path*',
    '/admin/:path*',
    '/api/:path*',
  ],
};
