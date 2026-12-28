import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Sin sesión → login
  if (!user) redirect('/login')

  // Buscar rol en usuarios_sistema
  const { data: usuario } = await supabase
    .from('usuarios_sistema')
    .select('rol')
    .eq('user_id', user.id)
    .maybeSingle()

  // Sin rol asignado → cerrar sesión y al login
  if (!usuario) {
    await supabase.auth.signOut()
    redirect('/login')
  }

  // Redirigir según rol
  // admin → /cajas (menú con todos los módulos)
  // caja  → /cajas (menú con cajas visibles, módulos atenuados)
  // Si en el futuro querés que admin vaya a otro lado, cambiá acá:
  if (usuario.rol === 'admin') {
    redirect('/cajas')
  }

  redirect('/cajas')
}