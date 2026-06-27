import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // Protect /dashboard and /cms routes
  if (!user && (pathname.startsWith('/dashboard') || pathname.startsWith('/cms'))) {
    const url = request.nextUrl.clone()
    url.pathname = '/auth/login'
    return NextResponse.redirect(url)
  }

  // If user is logged in, check role and status for protected routes
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single()

    // Block non-teacher users from CMS
    if (pathname.startsWith('/cms') && profile?.role !== 'teacher') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      return NextResponse.redirect(url)
    }

    // Block non-approved students from dashboard
    if (pathname.startsWith('/dashboard') && profile?.role === 'student') {
      if (profile?.status === 'pending') {
        const url = request.nextUrl.clone()
        url.pathname = '/auth/pending'
        return NextResponse.redirect(url)
      }
      if (profile?.status === 'blocked') {
        const url = request.nextUrl.clone()
        url.pathname = '/auth/blocked'
        return NextResponse.redirect(url)
      }
    }

    // Redirect teacher from dashboard to CMS
    if (pathname.startsWith('/dashboard') && profile?.role === 'teacher') {
      const url = request.nextUrl.clone()
      url.pathname = '/cms'
      return NextResponse.redirect(url)
    }

    // Redirect logged-in users from auth pages
    if (pathname.startsWith('/auth/login') || pathname.startsWith('/auth/signup')) {
      const url = request.nextUrl.clone()
      url.pathname = profile?.role === 'teacher' ? '/cms' : '/dashboard'
      return NextResponse.redirect(url)
    }
  }

  return supabaseResponse
}
