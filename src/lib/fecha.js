// lib/fecha.js
// Helpers de fecha en zona horaria de Bolivia (America/La_Paz, UTC-4)

const TZ = 'America/La_Paz'

/**
 * Devuelve la fecha actual en Bolivia como 'YYYY-MM-DD'
 */
export function hoyBolivia() {
    const now = new Date()
    const bolivia = new Date(now.toLocaleString('en-US', { timeZone: TZ }))
    const y = bolivia.getFullYear()
    const m = String(bolivia.getMonth() + 1).padStart(2, '0')
    const d = String(bolivia.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

/**
 * Convierte una fecha 'YYYY-MM-DD' a Date en zona horaria de Bolivia
 */
export function fechaBolivia(fechaStr) {
    const [y, m, d] = fechaStr.split('-').map(Number)
    return new Date(y, m - 1, d, 0, 0, 0)
}

/**
 * Día anterior a una fecha 'YYYY-MM-DD'
 */
export function diaAnterior(fechaStr) {
    const d = fechaBolivia(fechaStr)
    d.setDate(d.getDate() - 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${dd}`
}

/**
 * Primer día del mes de una fecha 'YYYY-MM-DD'
 */
export function primerDiaMes(fechaStr) {
    return fechaStr.slice(0, 8) + '01'
}

/**
 * Hora actual en Bolivia como 'HH:MM:SS'
 */
export function horaBolivia(date = new Date()) {
    return date.toLocaleTimeString('es-BO', {
        timeZone: TZ,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    })
}

/**
 * Formatea un Date a 'HH:MM:SS' en Bolivia
 */
export function formatHoraBolivia(date) {
    if (!date) return '—'
    return date.toLocaleTimeString('es-BO', {
        timeZone: TZ,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    })
}