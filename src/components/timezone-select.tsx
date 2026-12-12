import { useEffect, useState } from 'react'
import { fieldClass } from '#/components/form-field'
import { cn } from '#/lib/utils'

/**
 * Sélecteur de fuseau IANA (liste native : confortable sur mobile).
 * La liste complète n'est calculée qu'après le montage, pour éviter un écart d'hydratation.
 */
export function TimezoneSelect({
  id,
  value,
  onChange,
  onBlur,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
}) {
  const [zones, setZones] = useState<string[]>([])
  useEffect(() => {
    setZones(Intl.supportedValuesOf('timeZone'))
  }, [])
  const options = zones.includes(value) || !value ? zones : [value, ...zones]

  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className={cn(
        fieldClass,
        'w-full border border-input outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
      )}
    >
      {(options.length ? options : [value]).map((tz) => (
        <option key={tz} value={tz}>
          {tz.replaceAll('_', ' ')}
        </option>
      ))}
    </select>
  )
}

/** Fuseau du navigateur (côté client uniquement). */
export function detectTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'
  } catch {
    return 'Europe/Paris'
  }
}
