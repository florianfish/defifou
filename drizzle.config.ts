import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'drizzle-kit'

/** Fichier SQLite de la base D1 locale (créé par `pnpm db:migrate:local`), pour Drizzle Studio. */
function localD1File() {
  const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject'
  try {
    // Le plus récent : changer database_id dans wrangler.jsonc crée un nouveau fichier.
    const files = readdirSync(dir)
      .filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite')
      .map((f) => join(dir, f))
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
    return files[0]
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
