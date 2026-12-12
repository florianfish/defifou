import { useMemo } from 'react'
import { encode } from 'uqr'
import { cn } from '#/lib/utils'

/**
 * QR code en SVG (bibliothèque `uqr`, sans dépendance) : un seul `<path>` pour les modules sombres.
 * Couleurs fixes (tokens `qr`) : sombre sur clair, même en mode sombre, pour l'appareil photo.
 */
export function QrCode({ value, label, className }: { value: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(value, { ecc: 'M', border: 2 })
    let d = ''
    qr.data.forEach((row, y) => {
      row.forEach((dark, x) => {
        if (dark) d += `M${x} ${y}h1v1h-1z`
      })
    })
    return { size: qr.size, path: d }
  }, [value])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn('h-auto w-full rounded-xl bg-qr text-qr-foreground', className)}
    >
      <path d={path} fill="currentColor" />
    </svg>
  )
}
