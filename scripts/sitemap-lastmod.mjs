/**
 * scripts/sitemap-lastmod.mjs
 * Politique de `<lastmod>` du sitemap, en un seul endroit.
 *
 * - Pages : date du dernier commit touchant le fichier de la page.
 * - Repli : l'horodatage du build, quand rien de mieux n'est disponible.
 *
 * Le build ne sert que de repli : un lastmod qui bouge sans changement de
 * contenu est un faux signal pour les moteurs et ferait dériver la baseline SEO.
 *
 * Limite assumée : la date d'une page suit son propre fichier, pas les
 * composants qu'elle importe. Une refonte de composant partagé ne bouge donc
 * pas les lastmod — sous-déclarer vaut mieux que crier au loup.
 *
 * Prérequis : l'historique git complet. La CI GitHub clone avec
 * `fetch-depth: 0` ; Cloudflare Workers Builds clone en superficiel : on
 * complète alors l'historique (`git fetch --unshallow`) avant de lire les
 * dates. Si c'est impossible (hors ligne, pas de remote), tout retombe sur le
 * repli, et le build le signale.
 */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const git = (args, timeout) => {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout,
      // Jamais d'invite d'identifiants : un fetch sans accès échoue, il ne
      // bloque pas le build.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    }).trim()
  }
  catch {
    return ''
  }
}

/** Fichier source d'une route : /a-propos/ -> src/pages/a-propos.astro */
const pageSource = (pathname) => {
  const base = pathname.replace(/^\/|\/$/g, '') || 'index'
  return [`src/pages/${base}.astro`, `src/pages/${base}/index.astro`].find(existsSync) ?? null
}

/**
 * Fabrique la fonction passée au `serialize` de @astrojs/sitemap.
 * @param {string} fallback horodatage du build, utilisé en dernier recours
 */
export const createLastmod = (fallback) => {
  const isShallow = () => git(['rev-parse', '--is-shallow-repository']) !== 'false'
  let shallow = isShallow()
  if (shallow) {
    git(['fetch', '--unshallow', '--quiet', '--no-tags', 'origin'], 120_000)
    shallow = isShallow()
    console.log(shallow
      ? 'sitemap-lastmod: clone superficiel, historique introuvable — lastmod = horodatage du build'
      : 'sitemap-lastmod: clone superficiel complété (git fetch --unshallow) — lastmod = date du dernier commit de chaque page')
  }
  const cache = new Map()

  return (url) => {
    const { pathname } = new URL(url)
    if (shallow) return fallback

    if (!cache.has(pathname)) {
      const source = pageSource(pathname)
      const date = source ? git(['log', '-1', '--format=%cI', '--', source]) : ''
      cache.set(pathname, date || fallback)
    }
    return cache.get(pathname)
  }
}
