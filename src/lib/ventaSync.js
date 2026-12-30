// src/lib/ventaSync.js
export function createVentaSync({ supabase, caja, fecha, onError, onEstado }) {
    const pending = new Map()
    const pendingDeletes = new Map()
    let timer = null
    let flushing = false

    function notificar() {
        const hay = pending.size > 0 || pendingDeletes.size > 0 || flushing
        onEstado?.(hay ? 'guardando' : 'guardado')
    }

    function encolar(ticketId, orden, patch, numeroBloque) {
        const key = `${ticketId}:${orden}`
        pendingDeletes.delete(key)
        const prev = pending.get(key) || {}
        pending.set(key, {
            ticket_id: ticketId,
            orden,
            numero_bloque: numeroBloque ?? prev.numero_bloque ?? null,
            patch: { ...(prev.patch || {}), ...patch },
        })
        notificar()
        schedule()
    }
    function borrar(ticketId, orden, numeroBloque, opciones = {}) {
        const key = `${ticketId}:${orden}`
        pending.delete(key)
        if (opciones.esCabecera && !opciones.hayOtrasLineas) {
            pendingDeletes.delete(key)
            pending.set(key, {
                ticket_id: ticketId,
                orden,
                numero_bloque: numeroBloque ?? null,
                patch: {
                    codigo: null,
                    unidades: null,
                    precio_unitario: null,
                    total: 0,
                    pagado: null,
                    cambio: null,
                    vendido_a: null,
                },
            })
        } else {
            pendingDeletes.set(key, { ticket_id: ticketId, orden })
        }
        notificar()
        schedule()
    }

    function schedule() {
        if (timer) return
        timer = setTimeout(() => { timer = null; flush() }, 250)
    }

    async function flush() {
        if (flushing || (pending.size === 0 && pendingDeletes.size === 0)) return
        flushing = true
        notificar()
        const batch = Array.from(pending.values())
        const deletes = Array.from(pendingDeletes.values())
        pending.clear()
        pendingDeletes.clear()
        try {
            if (batch.length > 0) {
                const rows = batch.map(({ ticket_id, orden, numero_bloque, patch }) => ({
                    caja_id: caja.id, turno: caja.turno, fecha,
                    ticket_id,
                    orden_en_ticket: orden,
                    numero_bloque,
                    ...patch,
                }))
                const { error } = await supabase
                    .from('ventas_tarjetas')
                    .upsert(rows, { onConflict: 'caja_id,turno,fecha,ticket_id,orden_en_ticket' })
                if (error) throw error
            }
            for (const d of deletes) {
                const { error } = await supabase
                    .from('ventas_tarjetas')
                    .delete()
                    .eq('caja_id', caja.id).eq('turno', caja.turno).eq('fecha', fecha)
                    .eq('ticket_id', d.ticket_id).eq('orden_en_ticket', d.orden)
                if (error) throw error
            }
        } catch (e) {
            for (const item of batch) {
                const key = `${item.ticket_id}:${item.orden}`
                const actual = pending.get(key) || {}
                pending.set(key, {
                    ticket_id: item.ticket_id,
                    orden: item.orden,
                    numero_bloque: item.numero_bloque ?? actual.numero_bloque ?? null,
                    patch: { ...item.patch, ...(actual.patch || {}) },
                })
            }
            for (const d of deletes) pendingDeletes.set(`${d.ticket_id}:${d.orden}`, d)
            onError?.(e)
            setTimeout(flush, 1000)
        } finally {
            flushing = false
            notificar()
            if (pending.size > 0 || pendingDeletes.size > 0) schedule()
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

    return { encolar, borrar, flushNow }
}