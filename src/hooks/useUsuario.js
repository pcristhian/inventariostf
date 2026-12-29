'use client'

import { useState } from 'react'

export function useUsuario() {
    const [usuario] = useState({
        id: null,
        email: 'demo@local',
        rol: 'admin',
        loading: false,
    })
    return usuario
}