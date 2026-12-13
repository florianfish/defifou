import { execSync } from 'node:child_process'
import { cloudflare } from '@cloudflare/vite-plugin'
import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import pkg from './package.json' with { type: 'json' }

/** Commit court de la build, affiché avec la version (vide hors d'un dépôt git). */
function gitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return ''
  }
}

export default defineConfig({
  // Version affichée dans les réglages parent, pour les signalements de bug.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(gitCommit()),
  },
  resolve: { tsconfigPaths: true },
  // Les worktrees des agents (.claude/worktrees) ne doivent pas déclencher de rechargement.
  server: { watch: { ignored: ['**/.claude/**'] } },
  plugins: [
    paraglideVitePlugin({
      project: './project.inlang',
      outdir: './src/paraglide',
      strategy: ['baseLocale'],
      // Sortie physique identique à `pnpm i18n` : le serveur de dev et les contrôles
      // (typecheck, build) écrivent alors les mêmes fichiers sans se gêner.
      outputStructure: 'message-modules',
    }),
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})
