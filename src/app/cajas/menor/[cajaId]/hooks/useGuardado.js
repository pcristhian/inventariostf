'use client'

import { useRef, useCallback } from 'react'

export function useDebounce() {
    const timers = useRef({})

    const debounce = useCallback((key, fn, delay = 800) => {
        if (timers.current[key]) {
            clearTimeout(timers.current[key])
        }
        timers.current[key] = setTimeout(() => {
            fn()
            delete timers.current[key]
        }, delay)
    }, [])

    return { debounce }
}