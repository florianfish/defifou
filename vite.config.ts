import { cloudflare } from '@cloudflare/vite-plugin'
import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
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
