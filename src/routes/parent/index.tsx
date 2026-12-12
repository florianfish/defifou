import { createFileRoute } from '@tanstack/react-router'
import { Placeholder } from '#/components/placeholder'
import { m } from '#/paraglide/messages'

export const Route = createFileRoute('/parent/')({
  component: () => <Placeholder emoji="👨‍👩‍👧" title={m.parent_space()} phase="3" />,
})
