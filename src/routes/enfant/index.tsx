import { createFileRoute } from '@tanstack/react-router'
import { Placeholder } from '#/components/placeholder'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/enfant/')({
  component: () => <Placeholder emoji="🚀" title={m.child_space()} phase="4" />,
})
