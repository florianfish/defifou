import { createFileRoute } from '@tanstack/react-router'
import { sql } from 'drizzle-orm'
import { getDb } from '#/db'

/** Sonde de santé : vérifie que le Worker répond et que D1 est joignable. */
export const Route = createFileRoute('/api/health')({
  server: {
    handlers: {
      GET: async () => {
        try {
          await getDb().run(sql`select 1`)
          return Response.json({ ok: true, db: 'up' })
        } catch {
          return Response.json({ ok: false, db: 'down' }, { status: 503 })
        }
      },
    },
  },
})
