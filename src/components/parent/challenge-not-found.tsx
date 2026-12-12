import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { m } from '#/paraglide/messages'

export function ChallengeNotFound() {
  return (
    <>
      <p className="text-lg">{m.parent_error_not_found()}</p>
      <Button asChild size="lg" variant="outline">
        <Link to="/parent">{m.parent_back()}</Link>
      </Button>
    </>
  )
}
