import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import type * as React from 'react'
import { useState } from 'react'
import { CalibrationForm } from '#/components/calibration-form'
import { FormError } from '#/components/form-field'
import { HouseholdForm } from '#/components/household-form'
import { InviteSection } from '#/components/invite-section'
import { PushSettings } from '#/components/parent/push-notifications'
import { Button } from '#/components/ui/button'
import { errorMessage } from '#/lib/app-errors'
import { householdQuery, invitationsQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { resetSettings, updateCalibration, updateHousehold } from '#/server/household'

/** « v0.1.0 (abc1234) » : la version de l'instance, à citer dans un signalement de bug. */
function appVersion(): string {
  return __APP_COMMIT__ ? `v${__APP_VERSION__} (${__APP_COMMIT__})` : `v${__APP_VERSION__}`
}

export const Route = createFileRoute('/parent/reglages')({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(householdQuery),
      context.queryClient.ensureQueryData(invitationsQuery),
    ]),
  head: () => ({ meta: [{ title: `${m.settings_title()} · ${m.app_name()}` }] }),
  component: SettingsPage,
})

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
      <h2 id={id} className="text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  )
}

function SettingsPage() {
  const queryClient = useQueryClient()
  const { data: household } = useSuspenseQuery(householdQuery)
  const refresh = () => queryClient.invalidateQueries({ queryKey: householdQuery.queryKey })

  // Incrémenté après une remise à zéro pour remonter le formulaire avec les valeurs par défaut.
  const [formKey, setFormKey] = useState(0)
  const reset = useMutation({
    mutationFn: () => resetSettings(),
    onSuccess: async () => {
      await refresh()
      setFormKey((k) => k + 1)
    },
  })

  return (
    <>
      <Link to="/parent" className="min-h-12 self-start py-3 text-muted-foreground">
        ← {m.parent_back()}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{m.settings_title()}</h1>

      <Section id="settings-push" title={m.push_section_title()}>
        <PushSettings />
      </Section>

      <Section id="settings-household" title={m.settings_household_title()}>
        <HouseholdForm
          initial={{ name: household.name, timezone: household.timezone }}
          submitLabel={m.settings_save()}
          onSubmit={async (data) => {
            await updateHousehold({ data })
            await refresh()
          }}
        />
      </Section>

      <Section id="settings-calibration" title={m.settings_calibration_title()}>
        <p className="text-sm text-muted-foreground">{m.settings_calibration_intro()}</p>
        <CalibrationForm
          key={formKey}
          initial={household.calibration}
          onSubmit={async (data) => {
            await updateCalibration({ data })
            await refresh()
          }}
        />
        <FormError message={reset.error ? errorMessage(reset.error) : null} />
        <Button
          variant="outline"
          size="lg"
          disabled={!household.hasOverrides || reset.isPending}
          onClick={() => reset.mutate()}
        >
          {m.settings_reset()}
        </Button>
      </Section>

      <Section id="settings-coparent" title={m.invite_section_title()}>
        <p className="text-sm text-muted-foreground">{m.invite_section_intro()}</p>
        <InviteSection />
      </Section>

      <p className="text-center text-xs text-muted-foreground">
        {m.settings_version({ version: appVersion() })}
      </p>
    </>
  )
}
