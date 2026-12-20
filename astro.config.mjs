import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import { createLastmod } from './scripts/sitemap-lastmod.mjs'
import { THEME_SCRIPT } from './src/lib/theme-script.ts'
import { IDENTITY } from './src/config/identity.ts'

// Cloudflare sert chaque page en `/chemin/index.html` : l'URL avec slash
// final répond 200, la version sans slash redirige vers elle (html_handling
// auto-trailing-slash, wrangler.jsonc). On aligne donc canonical + sitemap +
// liens internes sur la forme avec slash (trailingSlash + format directory).

// <lastmod> : date du dernier commit touchant la page, repli sur l'horodatage
// du build — politique détaillée dans scripts/sitemap-lastmod.mjs.
const buildStamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
const lastmodFor = createLastmod(buildStamp)

// Astro émet la CSP en <meta> sur chaque page, avec les hashes des scripts et
// styles qu'il traite — les autres en-têtes HTTP (sécurité, cache) sont dans
// public/_headers. Reste à déclarer à la main le script anti-flash
// (`is:inline`, donc non traité par Astro) — le JSON-LD, lui, est haché page par page dans BaseLayout.
const themeScriptHash = `sha256-${createHash('sha256').update(THEME_SCRIPT, 'utf8').digest('base64')}`

// Anciennes URL encore connues de Google (Search Console, 23/10/2026) qui ont
// un équivalent : Cloudflare répond par une vraie 301 (dist/_redirects, écrit
// à la fin du build depuis cette table). Astro émet en plus une page meta
// refresh (noindex, canonical vers la cible), servie seulement hors
// Cloudflare (astro dev, preview).
// Les URL sans équivalent restent en 404. Garder chaque renvoi au moins un
// an : Google ne transfère l'indexation qu'après plusieurs passages, et
// /structures/, retiré un mois après la refonte, était encore indexée en 404.
const REDIRECTS = {
  '/andy-zebus/': '/a-propos/',
  '/propos/': '/a-propos/',
  '/references/': '/projets/',
  '/services/': '/',
  '/structures/': '/projets/',
  // Lien court de réservation, seul lien affiché par le site et la plaquette :
  // renvoie vers l'outil de rendez-vous (src/config/identity.ts).
  '/rdv/': IDENTITY.bookingTarget,
}

// dist/_redirects : une ligne par forme d'URL (avec et sans slash final,
// Cloudflare compare le chemin exact). Les règles passent avant les fichiers
// statiques : les pages meta refresh ne sont jamais servies en prod.
// 301 pour une page du site (transfert d'indexation) ; 302 vers un site tiers
// (/rdv/) : une 301 resterait en cache chez les visiteurs si l'outil de
// rendez-vous change.
const cloudflareRedirects = {
  name: 'pxlc:cloudflare-redirects',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const lines = Object.entries(REDIRECTS).flatMap(([from, to]) =>
        [from, from.replace(/\/$/, '')].map(path => `${path} ${to} ${to.startsWith('/') ? 301 : 302}`))
      await writeFile(new URL('_redirects', dir), `${lines.join('\n')}\n`)
    },
  },
}

export default defineConfig({
  site: 'https://pxlc.fr',
  trailingSlash: 'always',
  redirects: REDIRECTS,
  build: { format: 'directory' },
  // Préchargement natif : chaque lien interne est chargé dès qu'il devient
  // visible, la page suivante s'affiche sans attente. Requêtes same-origin
  // (connect-src 'self') ; le script est traité, donc haché, par Astro.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "base-uri 'self'",
        "connect-src 'self'",
        "font-src 'self'",
        "form-action 'self'",
        "frame-src 'none'",
        "img-src 'self' data:",
        "manifest-src 'self'",
        "object-src 'none'",
        // Pas de script-src-attr : Astro le refuse dans `directives`, et un
        // script-src à base de hashes (sans 'unsafe-inline') bloque déjà les
        // gestionnaires inline type onclick=.
        'upgrade-insecure-requests',
      ],
      scriptDirective: { hashes: [themeScriptHash] },
      // Le verrou de scroll du menu mobile écrit un style inline à
      // l'exécution : les attributs `style` doivent rester autorisés. Portée
      // limitée à `style-src-attr` — les feuilles et balises <style>, elles,
      // restent couvertes par les hashes générés par Astro.
      styleDirective: { resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }] },
    },
  },
  integrations: [
    cloudflareRedirects,
    // Sitemap officiel : `dist/sitemap-index.xml` + `dist/sitemap-0.xml`.
    // Les pages 404/500 sont exclues par l'intégration ; le filtre retire les
    // pages en noindex (seo-lint refuse une page noindex dans le sitemap).
    sitemap({
      filter: page => !page.endsWith('/plaquette/'),
      serialize: item => ({ ...item, lastmod: lastmodFor(item.url) }),
    }),
  ],
})
