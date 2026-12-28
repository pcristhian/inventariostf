import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from './logout-button'

export const dynamic = 'force-dynamic'

const MODULOS = [
  {
    id: 'mayor',
    nombre: 'Caja Mayor',
    descripcion: 'Tarjetas, chips y recargas por mayor',
    href: '/caja/mayor',
    icono: '📦',
  },
  {
    id: 'menor',
    nombre: 'Caja Menor',
    descripcion: 'Ventas por menor',
    href: '/caja/menor',
    icono: '🛒',
  },
]

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <main className="min-h-screen p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Panel de Cajas</h1>
            <p className="text-gray-600 text-sm">Sesión: {user.email}</p>
          </div>
          <LogoutButton />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {MODULOS.map((mod) => (
            <Link
              key={mod.id}
              href={mod.href}
              className="block p-6 border rounded-lg hover:border-black transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-3xl">{mod.icono}</span>
                <div>
                  <h2 className="text-lg font-semibold">{mod.nombre}</h2>
                  <p className="text-sm text-gray-600">{mod.descripcion}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  )
}