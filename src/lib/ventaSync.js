// src/lib/ventaSync.js
export function createVentaSync({ supabase, caja, fecha, onError, onEstado }) {
    const pending = new Map()
    let timer = null
    let flushing = false

    function notificar() {
        onEstado?.(pending.size > 0 || flushing ? 'guardando' : 'guardado')
    }

    function encolar(ticketId, orden, patch) {
        const key = `${ticketId}:${orden}`
        const prev = pending.get(key)?.patch || {}
        pending.set(key, { ticket_id: ticketId, orden, patch: { ...prev, ...patch } })
        notificar()
        schedule()
    }

    function schedule() {
        if (timer) return
        timer = setTimeout(() => { timer = null; flush() }, 250)
    }

    async function flush() {
        if (flushing || pending.size === 0) return
        flushing = true
        notificar()
        const batch = Array.from(pending.values())
        pending.clear()
        try {
            const rows = batch.map(({ ticket_id, orden, patch }) => ({
                caja_id: caja.id,
                turno: caja.turno,
                fecha,
                ticket_id,
                orden_en_ticket: orden,
                ...patch,
            }))
            const { error } = await supabase
                .from('ventas_tarjetas')
                .upsert(rows, { onConflict: 'caja_id,turno,fecha,ticket_id,orden_en_ticket' })
            if (error) throw error
        } catch (e) {
            for (const item of batch) {
                const key = `${item.ticket_id}:${item.orden}`
                const actual = pending.get(key)?.patch || {}
                pending.set(key, { ticket_id: item.ticket_id, orden: item.orden, patch: { ...item.patch, ...actual } })
            }
            onError?.(e)
            setTimeout(flush, 1000)
        } finally {
            flushing = false
            notificar()
            if (pending.size > 0) schedule()
        }
    }

    function flushNow() {
        if (timer) { clearTimeout(timer); timer = null }
        return flush()
    }

    if (typeof window !== 'undefined') {
        window.addEventListener('beforeunload', () => flushNow())
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') flushNow()
        })
    }

    return { encolar, flushNow }
}