'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useUsuario } from '@/hooks/useUsuario'

const CAJAS = [
    { id: 1, nombre: 'Caja 1 · Mayor', tipo: 'mayor' },
    { id: 2, nombre: 'Caja 2 · Menor', tipo: 'menor' },
    { id: 3, nombre: 'Caja 3 · Mayor', tipo: 'mayor' },
    { id: 4, nombre: 'Caja 4 · Menor', tipo: 'menor' },
]

export default function DashboardLayout({ children }) {
    const pathname = usePathname()
    const usuario = useUsuario()

    const linkClass = (href) =>
        `px-3 py-2 rounded-md text-sm font-semibold transition-colors ${pathname === href || pathname.startsWith(href + '/')
            ? 'bg-blue-700 text-white'
            : 'text-slate-700 hover:bg-slate-100'
        }`

    return (
        <div className="min-h-screen flex flex-col bg-gray-50">
            <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
                <div className="px-4 py-2 flex items-center gap-2 flex-wrap">
                    <Link href="/cajas" className="font-bold text-lg text-blue-800 mr-4">
                        Inventarios TF
                    </Link>
                    <nav className="flex items-center gap-1 flex-wrap">
                        <Link href="/cajas" className={linkClass('/cajas')}>Cajas</Link>
                        {CAJAS.map(c => (
                            <Link key={c.id} href={`/cajas/${c.tipo}/${c.id}`} className={linkClass(`/cajas/${c.tipo}/${c.id}`)}>
                                {c.nombre}
                            </Link>
                        ))}
                        <Link href="/distribucion" className={linkClass('/distribucion')}>Distribución</Link>
                        <Link href="/inventario/tarjetas" className={linkClass('/inventario/tarjetas')}>Inventario</Link>
                    </nav>
                    <div className="ml-auto text-xs text-slate-500 font-mono">
                        {usuario.email} · {usuario.rol}
                    </div>
                </div>
            </header>
            <main className="flex-1">{children}</main>
        </div>
    )
}