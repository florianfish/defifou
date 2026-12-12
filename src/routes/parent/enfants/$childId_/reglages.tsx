import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { ChildForm } from '#/components/child-form'
import { FormError } from '#/components/form-field'
import { ChildDevices } from '#/components/parent/child-devices'
import { Button } from '#/components/ui/button'
import { AppError, errorMessage } from '#/lib/app-errors'
import type { ChildAvatar } from '#/lib/avatars'
import { childQuery, childrenQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { archiveChild, updateChild } from '#/server/children'

export const Route = createFileRoute('/parent/enfants/$childId_/reglages')({
  loader: async ({ context, params }) => {
    try {
      return await context.queryClient.ensureQueryData(childQuery(params.childId))
    } catch (e) {
      // Enfant inconnu, d'un autre foyer ou identifiant invalide : même réponse, 404.
      if (e instanceof Error && e.message !== AppError.unauthenticated) throw notFound()
      throw e
    }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `${loaderData ? m.child_settings_title({ name: loaderData.name }) : m.child_edit_title()} · ${m.app_name()}`,
      },
    ],
  }),
  notFoundComponent: ChildNotFound,
  component: ChildSettingsPage,
})

function ChildNotFound() {
  return (
    <>
      <p className="text-lg">{m.parent_error_not_found()}</p>
      <Button asChild size="lg" variant="outline">
        <Link to="/parent">{m.parent_back()}</Link>
      </Button>
    </>
  )
}

function ChildSettingsPage() {
  const { childId } = Route.useParams()
  const { data: child } = useSuspenseQuery(childQuery(childId))
  const queryClient = useQueryClient()
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)

  const archive = useMutation({
    mutationFn: () => archiveChild({ data: { childId } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: childrenQuery.queryKey })
      await router.navigate({ to: '/parent' })
    },
  })

  return (
    <>
      <Link
        to="/parent/enfants/$childId"
        params={{ childId }}
        className="min-h-12 self-start py-3 text-muted-foreground"
      >
        ← {m.child_settings_back({ name: child.name })}
      </Link>
      <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight">
        <span aria-hidden="true">{child.avatar}</span>
        {m.child_settings_title({ name: child.name })}
      </h1>
      <section aria-labelledby="profile-title" className="flex flex-col gap-4">
        <h2 id="profile-title" className="text-lg font-semibold">
          {m.child_settings_profile()}
        </h2>
        <ChildForm
          initial={{ name: child.name, avatar: child.avatar as ChildAvatar }}
          submitLabel={m.child_save_submit()}
          onSubmit={async (data) => {
            await updateChild({ data: { ...data, childId } })
            await queryClient.invalidateQueries({ queryKey: childrenQuery.queryKey })
            await router.navigate({ to: '/parent/enfants/$childId', params: { childId } })
          }}
        />
      </section>

      <ChildDevices childId={childId} childName={child.name} />

      <section aria-labelledby="archive-title" className="mt-4 flex flex-col gap-3 border-t pt-6">
        <h2 id="archive-title" className="text-lg font-semibold">
          {m.child_archive_title()}
        </h2>
        <p className="text-sm text-muted-foreground">{m.child_archive_text({ name: child.name })}</p>
        <FormError message={archive.error ? errorMessage(archive.error) : null} />
        {confirming ? (
          <div className="flex flex-col gap-3">
            <Button
              variant="destructive"
              size="lg"
              disabled={archive.isPending}
              onClick={() => archive.mutate()}
            >
              {m.child_archive_confirm({ name: child.name })}
            </Button>
            <Button variant="ghost" size="lg" onClick={() => setConfirming(false)}>
              {m.parent_cancel()}
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
            {m.child_archive_submit()}
          </Button>
        )}
      </section>
    </>
  )
}
