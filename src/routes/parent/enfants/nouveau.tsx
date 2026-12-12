import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { ChildForm } from '#/components/child-form'
import { childrenQuery } from '#/lib/queries'
import { m } from '#/paraglide/messages'
import { createChild } from '#/server/children'

export const Route = createFileRoute('/parent/enfants/nouveau')({
  head: () => ({ meta: [{ title: `${m.child_add()} · ${m.app_name()}` }] }),
  component: NewChildPage,
})

function NewChildPage() {
  const queryClient = useQueryClient()
  const router = useRouter()

  return (
    <>
      <Link to="/parent" className="min-h-12 self-start py-3 text-muted-foreground">
        ← {m.parent_back()}
      </Link>
      <h1 className="text-3xl font-bold tracking-tight">{m.child_add()}</h1>
      <ChildForm
        submitLabel={m.child_create_submit()}
        onSubmit={async (data) => {
          await createChild({ data })
          await queryClient.invalidateQueries({ queryKey: childrenQuery.queryKey })
          await router.navigate({ to: '/parent' })
        }}
      />
    </>
  )
}
