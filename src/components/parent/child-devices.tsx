import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { FormError } from '#/components/form-field'
import { QrCode } from '#/components/qr-code'
import { Button } from '#/components/ui/button'
import { secondsLeft } from '#/core/pairing'
import { errorMessage } from '#/lib/app-errors'
import { devicesQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { createPairingCode, revokeDevice } from '#/server/devices'

interface Pairing {
  code: string
  expiresAt: Date
  createdAt: Date
}

const formatDate = (d: Date) => d.toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })

/** Compte à rebours « 9:58 », rafraîchi chaque seconde. */
function useSecondsLeft(expiresAt: Date): number {
  const [left, setLeft] = useState(() => secondsLeft(expiresAt, new Date()))
  useEffect(() => {
    setLeft(secondsLeft(expiresAt, new Date()))
    const timer = setInterval(() => setLeft(secondsLeft(expiresAt, new Date())), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])
  return left
}

function PairingPanel({
  pairing,
  childName,
  onRenew,
  onClose,
  renewing,
}: {
  pairing: Pairing
  childName: string
  onRenew: () => void
  onClose: () => void
  renewing: boolean
}) {
  const left = useSecondsLeft(pairing.expiresAt)
  const origin = window.location.origin
  const url = `${origin}/appairer?code=${pairing.code}`
  const expired = left === 0
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <div className="flex flex-col items-center gap-4 rounded-xl bg-secondary p-4 text-center text-secondary-foreground">
      <p className="font-semibold">{m.device_code_title({ name: childName })}</p>
      {expired ? (
        <p role="status" className="text-lg font-medium">
          {m.device_code_expired()}
        </p>
      ) : (
        <>
          <QrCode value={url} label={m.device_qr_alt()} className="max-w-56 p-2" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm">{m.device_code_label()}</span>
            <span className="font-mono text-4xl font-bold tracking-[0.3em]" aria-live="off">
              {pairing.code}
            </span>
          </div>
          <p className="text-sm" aria-live="off">
            {m.device_code_expires({ time })}
          </p>
          <p className="text-sm">{m.device_code_scan({ url: `${window.location.host}/appairer` })}</p>
        </>
      )}
      <div className="flex w-full flex-col gap-2">
        {expired && (
          <Button size="lg" disabled={renewing} onClick={onRenew}>
            {m.device_code_new()}
          </Button>
        )}
        <Button variant="ghost" size="lg" onClick={onClose}>
          {m.parent_cancel()}
        </Button>
      </div>
    </div>
  )
}

/** Section « Appareils » de la fiche enfant : appairage par QR code, liste et révocation. */
export function ChildDevices({ childId, childName }: { childId: string; childName: string }) {
  const queryClient = useQueryClient()
  const [pairing, setPairing] = useState<Pairing | null>(null)
  const [paired, setPaired] = useState(false)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  // Requête côté client uniquement : les dates sont formatées dans le fuseau du navigateur.
  // Pendant l'affichage d'un code, on surveille l'arrivée du nouvel appareil.
  const devices = useQuery({ ...devicesQuery(childId), refetchInterval: pairing ? 3000 : false })

  useEffect(() => {
    if (!pairing || !devices.data) return
    if (devices.data.some((d) => d.createdAt.getTime() >= pairing.createdAt.getTime())) {
      setPairing(null)
      setPaired(true)
    }
  }, [devices.data, pairing])

  const create = useMutation({
    mutationFn: () => createPairingCode({ data: { childId } }),
    onSuccess: (result) => {
      setPaired(false)
      setPairing(result)
    },
  })

  const revoke = useMutation({
    mutationFn: (deviceId: string) => revokeDevice({ data: { childId, deviceId } }),
    onSuccess: () => {
      setConfirmingId(null)
      return queryClient.invalidateQueries({ queryKey: devicesQuery(childId).queryKey })
    },
  })

  const error = create.error ?? revoke.error

  return (
    <section aria-labelledby="devices-title" className="flex flex-col gap-4 border-t pt-6">
      <h2 id="devices-title" className="text-lg font-semibold">
        {m.device_section_title()}
      </h2>
      <p className="text-sm text-muted-foreground">{m.device_section_text({ name: childName })}</p>
      <FormError message={error ? errorMessage(error) : null} />

      {paired && (
        <p role="status" className="rounded-lg bg-success/15 px-4 py-3 font-medium">
          ✅ {m.device_paired()}
        </p>
      )}

      {pairing ? (
        <PairingPanel
          pairing={pairing}
          childName={childName}
          renewing={create.isPending}
          onRenew={() => create.mutate()}
          onClose={() => setPairing(null)}
        />
      ) : (
        <Button size="lg" disabled={create.isPending} onClick={() => create.mutate()}>
          📱 {m.device_link()}
        </Button>
      )}

      {devices.data && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{m.device_list_title()}</h3>
          {devices.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">{m.device_list_empty()}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {devices.data.map((device) => (
                <li key={device.id} className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{device.label}</span>
                      <span className="text-sm text-muted-foreground">
                        {m.device_linked_on({ date: formatDate(device.createdAt) })}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {device.lastSeenAt
                          ? m.device_last_seen({ date: formatDate(device.lastSeenAt) })
                          : m.device_never_seen()}
                      </span>
                    </div>
                    {confirmingId !== device.id && (
                      <Button
                        variant="ghost"
                        size="lg"
                        className="shrink-0 px-3 text-destructive"
                        onClick={() => setConfirmingId(device.id)}
                      >
                        {m.device_revoke()}
                      </Button>
                    )}
                  </div>
                  {confirmingId === device.id && (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm">
                        {m.device_revoke_text({ label: device.label, name: childName })}
                      </p>
                      <Button
                        variant="destructive"
                        size="lg"
                        disabled={revoke.isPending}
                        onClick={() => revoke.mutate(device.id)}
                      >
                        {m.device_revoke_confirm()}
                      </Button>
                      <Button variant="ghost" size="lg" onClick={() => setConfirmingId(null)}>
                        {m.parent_cancel()}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
