import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { needsSecondStep } from "@/lib/mfa";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const protectedPath = pathname.startsWith("/dashboard") || pathname.startsWith("/kind") || pathname.startsWith("/noodmap") || pathname.startsWith("/afdrukken");

  if (!user && protectedPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // Tweestapsverificatie: ingelogd met alleen een wachtwoord is niet genoeg als er een code is ingesteld.
  if (user && protectedPath) {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (needsSecondStep(session?.access_token, user.factors)) {
      const url = request.nextUrl.clone();
      url.pathname = "/login/verificatie";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const guestOnlyPaths = ["/login", "/forgot-wachtwoord"];
  if (user && guestOnlyPaths.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
