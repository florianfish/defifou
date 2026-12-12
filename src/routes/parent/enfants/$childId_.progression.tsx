import { createFileRoute, redirect } from '@tanstack/react-router'

// Ancienne page de progression : son contenu vit désormais sur la page de l'enfant.
export const Route = createFileRoute('/parent/enfants/$childId_/progression')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/parent/enfants/$childId', params: { childId: params.childId }, replace: true })
  },
})
