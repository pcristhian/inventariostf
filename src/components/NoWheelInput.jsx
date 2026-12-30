'use client'

import { useEffect } from 'react'

export default function NoWheelInput() {
    useEffect(() => {
        const handler = (e) => {
            const el = e.target
            if (el && el.tagName === 'INPUT' && el.type === 'number') {
                el.blur()
            }
        }
        document.addEventListener('wheel', handler, { passive: true })
        return () => document.removeEventListener('wheel', handler)
    }, [])
    return null
}