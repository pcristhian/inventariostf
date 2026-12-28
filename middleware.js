import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function middleware(request) {
    let response = NextResponse.next({ request })
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
            cookies: {
                getAll() { return request.cookies.getAll() },
                setAll(c) {
                    c.forEach(({ name, value }) => request.cookies.set(name, value))
                    response = NextResponse.next({ request })
                    c.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
                },
            },
        }
    )

    const { data: { user } } = await supabase.auth.getUser()
    const path = request.nextUrl.pathname

    const rutasPrivadas = ['/cajas', '/inventario', '/distribucion']
    if (!user && rutasPrivadas.some(r => path.startsWith(r))) {
        return NextResponse.redirect(new URL('/login', request.url))
    }

    if (user) {
        const { data: usuario } = await supabase
            .from('usuarios_sistema')
            .select('rol')
            .eq('user_id', user.id)
            .maybeSingle()

        const rol = usuario?.rol ?? null

        // Sin rol → fuera
        if (!rol && path !== '/login') {
            await supabase.auth.signOut()
            return NextResponse.redirect(new URL('/login', request.url))
        }

        // Rutas admin → solo admin
        const rutasAdmin = ['/inventario', '/distribucion']
        if (rutasAdmin.some(r => path.startsWith(r)) && rol !== 'admin') {
            return NextResponse.redirect(new URL('/cajas?acceso=denegado', request.url))
        }
    }

    return response
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}