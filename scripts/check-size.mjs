// Vérifie que le Worker reste sous la limite gratuite de Cloudflare (3 Mio compressés).
// Échoue au-delà de 2,5 Mio pour garder de la marge. À lancer après `pnpm build`.
import { execSync } from 'node:child_process'

const LIMIT_KIB = 2.5 * 1024
const out = execSync('pnpm exec wrangler deploy --dry-run 2>&1', {
  encoding: 'utf8',
  env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
})
const match = out.match(/Total Upload: [\d.]+ KiB \/ gzip: ([\d.]+) KiB/)
if (!match) {
  console.error(out)
  throw new Error('Taille du Worker introuvable dans la sortie de wrangler')
}
const gzip = Number(match[1])
console.log(`Worker : ${gzip.toFixed(0)} Kio compressés (seuil ${LIMIT_KIB} Kio)`)
if (gzip > LIMIT_KIB) process.exit(1)
