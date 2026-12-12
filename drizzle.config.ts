import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'drizzle-kit'

/** Fichier SQLite de la base D1 locale (créé par `pnpm db:migrate:local`), pour Drizzle Studio. */
function localD1File() {
  const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject'
  try {
    const file = readdirSync(dir).find((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')
    return file ? join(dir, file) : undefined
  } catch {
    return undefined
  }
}

const url = localD1File()

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './drizzle',
  ...(url ? { dbCredentials: { url } } : {}),
})
