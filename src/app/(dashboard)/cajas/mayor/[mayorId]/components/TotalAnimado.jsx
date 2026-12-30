'use client'

import { useEffect, useRef } from 'react'
import { useMotionValue, useTransform, animate, motion } from 'framer-motion'

export default function TotalAnimado({ valor }) {
    const motionVal = useMotionValue(valor)
    const display = useTransform(motionVal, (v) =>
        `Bs. ${Number(v).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    )
    const prevRef = useRef(valor)

    useEffect(() => {
        if (valor === prevRef.current) return
        const controls = animate(motionVal, valor, {
            duration: 0.45,
            ease: 'easeOut',
        })
        prevRef.current = valor
        return () => controls.stop()
    }, [valor, motionVal])

    return (
        <motion.div className="text-2xl font-black text-emerald-300 font-mono leading-tight">
            <motion.span>{display}</motion.span>
        </motion.div>
    )
}