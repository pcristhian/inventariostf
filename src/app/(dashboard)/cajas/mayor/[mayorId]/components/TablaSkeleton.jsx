'use client'

export default function TablaSkeleton() {
    return (
        <div className="bg-white border-2 border-slate-300 rounded-lg shadow-md p-4">
            <div className="animate-pulse space-y-2">
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="h-12 bg-slate-200 rounded" />
                ))}
            </div>
        </div>
    )
}