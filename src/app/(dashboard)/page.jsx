// src/app/(dashboard)/cajas/page.jsx
'use client'

import Link from 'next/link'

const CAJAS = [
    { id: 1, nombre: 'Caja 1', tipo: 'mayor', turno: 'Mañana', desc: 'Mayor · bloques de 3' },
    { id: 2, nombre: 'Caja 2', tipo: 'menor', turno: 'Mañana', desc: 'Menor · conteo diario' },
    { id: 3, nombre: 'Caja 3', tipo: 'mayor', turno: 'Tarde', desc: 'Mayor · bloques de 3' },
    { id: 4, nombre: 'Caja 4', tipo: 'menor', turno: 'Tarde', desc: 'Menor · conteo diario' },
]

export default function CajasPage() {
    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold text-slate-800 mb-4">Elegí una caja</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {CAJAS.map(c => (
                    <Link
                        key={c.id}
                        href={`/cajas/${c.tipo}/${c.id}`}
                        className="block bg-white border-2 border-slate-200 rounded-lg p-4 hover:border-blue-500 hover:shadow-md transition-all"
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-lg font-bold text-blue-800">{c.nombre}</span>
                            <span className={`text-xs font-bold px-2 py-0.5 rounded ${c.tipo === 'mayor' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                                }`}>
                                {c.tipo.toUpperCase()}
                            </span>
                        </div>
                        <p className="text-sm text-slate-600">{c.turno}</p>
                        <p className="text-xs text-slate-400 mt-1">{c.desc}</p>
                    </Link>
                ))}
            </div>
        </div>
    )
}