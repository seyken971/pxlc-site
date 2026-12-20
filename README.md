# pxlc.fr — site vitrine de PXLC

Site vitrine de **PXLC**, soutien à la parentalité (spécialité numérique et écrans) porté par Andy Zébus aux Abymes (Guadeloupe).  
Déployé sur **https://pxlc.fr**.

## Stack

| Couche        | Tech                                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| Framework     | [Astro](https://astro.build) 7 — 100 % statique, zéro JS hydraté (scripts vanilla inline) · prefetch natif au scroll |
| SEO           | Graphe schema.org à la main (`src/lib/schema.ts`) · sitemap `@astrojs/sitemap` · CSP native (`security.csp`) · cartes OG en endpoints (`src/pages/og/`) · liens vérifiés en post-build |
| Images        | `astro:assets` (sources `src/assets/photos/`, WebP auto)                                |
| Icônes        | SVG vendorées dans `src/icons/` (imports natifs Astro — Lucide, Simple Icons)            |
| Fonts         | woff2 auto-hébergées (`fonts.css` écrit à la main, pas de Google CDN)                   |
| Hosting       | Cloudflare Workers (Static Assets) — build statique dans `dist/`, déployé par Workers Builds, l'intégration Git de Cloudflare (`wrangler.jsonc`) |
| CI            | GitHub Actions `ci.yml` — lint + typecheck + build (gates) + a11y (bloquant pour `npm run release`) · Lighthouse et liens externes (lychee) hebdo (info) |
| Environnement | Node 24 LTS                                                                             |

## Démarrage rapide

```bash
npm install
npm run dev       # http://localhost:4321
```

## Scripts

`npm run build` enchaîne automatiquement les hooks npm :

- **prebuild** : `gen:tokens` → `design` → `ds-lint`
- **build** : `astro build` (pages statiques dans `dist/`)
- **postbuild** : `check-links` → `schema-check` → `seo-lint` (h1 unique, titles et descriptions uniques, alt présents) → `seo-check` (baseline SEO)

Un build qui casse sur ces gates signale une règle brand, contenu ou lien violée — pas un bug à contourner.

| Commande                   | Rôle                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`              | Serveur de dev Astro (predev : gen:tokens + design)                                                                             |
| `npm run build`            | Build statique complet → `dist/` (gates pre/post ci-dessus)                                                                     |
| `npm run preview`          | Sert `dist/` en local                                                                                                           |
| `npm run gen:tokens`       | Régénère le bloc `--pxlc-*` dans `tokens.css` depuis `brand-colors.ts`                                                          |
| `npm run design`           | Génère `design.md` depuis `tokens.css` + `styles.css`                                                                           |
| `npm run ds-lint`          | Lint du design system (tokens, règles brand R1-R12)                                                                             |
| `npm run seo:snapshot`     | Capture la surface SEO d'un build (voir non-régression SEO)                                                                     |
| `npm run check-links`      | Vérifie les liens internes du build (slash final, ancres)                                                                       |
| `npm run lint`             | ESLint flat config (astro + TS)                                                                                                 |
| `npm run lint:fix`         | ESLint avec auto-fix                                                                                                            |
| `npm run typecheck`        | `astro check`                                                                                                                   |
| `npm run a11y`             | Audit axe-core statique (jsdom)                                                                                                 |
| `npm run a11y:runtime`     | Audit axe-core Playwright (Chromium headless, couvre menu mobile + FAQ ouverts)                                                 |
| `npm run lighthouse`       | Lighthouse mobile sur 7 routes (Chrome headless) — Markdown summary CI-aware                                                    |
| `npm run plaquette`        | Build puis export de `/plaquette/` en PDF A4 (`public/files/plaquette-pxlc.pdf`, Chromium Playwright) — à relancer et committer avec toute modification de la page ; `plaquette:previews` ajoute un PNG par feuille dans `.previews/` |
| `npm run release -- <n>`  | Sortie d'une PR : CI, fusion en squash, déploiement, vérification de la prod, puis soumission IndexNow des pages modifiées (`scripts/indexnow.mjs`) |
| `npm run indexnow`        | Soumet à IndexNow (Bing, Yandex, Naver, Seznam) les pages du sitemap de prod modifiées depuis HEAD ; `-- --all` pour tout resoumettre, `-- --dry-run` pour voir le payload |

## Architecture des couleurs (source unique)

```
src/lib/brand-colors.ts            ← source canonique (TypeScript)
    │
    ├── consommé par src/lib/og-templates.ts (rendu OG, hex direct)
    │
    └── scripts/generate-tokens.mjs  → régénère le bloc BRAND HEX dans
           src/styles/tokens.css  (--pxlc-*)
                 ↓
           consommé runtime par toute la feuille de style
```

Pour modifier une couleur : éditer `brand-colors.ts` — `prebuild` synchronise `tokens.css` automatiquement.

## Non-régression SEO

`docs/seo-baseline/` contient la référence de la surface SEO (canonical, title, metas, og/twitter, JSON-LD trié, sitemap, robots.txt). Toute modification SEO-sensible se vérifie ainsi :

```bash
npm run build
node scripts/seo-snapshot.mjs dist docs/seo-current
git diff --no-index docs/seo-baseline docs/seo-current
```

Le diff doit être vide hors deltas volontaires, déclarés dans la PR. Après un changement SEO volontaire mergé, re-capturer la baseline.

## Pages

| Route               | Description                                          |
| ------------------- | ---------------------------------------------------- |
| `/`                 | Accueil                                              |
| `/a-propos`         | Présentation d'Andy Zébus                            |
| `/projets`          | Projets menés avec les structures (ex-`/structures`, redirigée) |
| `/plaquette`        | Plaquette de présentation (6 feuilles A4, source du PDF) |
| `/contact`          | RDV 20 min, demande de devis par e-mail, téléphone   |
| `/mentions-legales` | Mentions légales                                     |
| `/accessibilite`    | Déclaration d'accessibilité (modèle RGAA)            |
| `/404`              | Page introuvable                                     |

## CI

Le déploiement est fait par **Cloudflare Workers Builds** (intégration Git du Worker `pxlc-site`, configurée dans le tableau de bord Cloudflare) : chaque push sur `main` est construit et publié en production, chaque PR reçoit un build de prévisualisation (check « Workers Builds: pxlc-site »).

Le workflow `ci.yml` est la gate de qualité, sur `push main` et sur chaque **pull request** :

```
checkout → node 24 → npm install → lint → typecheck
→ build (gates pre/post) → verify output (index, sitemap, robots, _headers, clé IndexNow)
→ a11y static → a11y runtime (Playwright Chromium)
```

Workers Builds ne l'attend pas : `main` ne reçoit que des PR fusionnées par `npm run release`, qui exige cette CI et la prévisualisation Cloudflare de la PR vertes avant de fusionner, puis attend le build Cloudflare du commit de fusion et vérifie la prod.

En-têtes HTTP (sécurité, cache immuable de `/_astro/*`) : `public/_headers`, lu par Cloudflare au déploiement. Redirections des anciennes URL : `dist/_redirects`, écrit en fin de build depuis la table `REDIRECTS` d'`astro.config.mjs` (301 vers une page du site, 302 vers un site tiers). La CSP reste émise en `<meta>` par Astro.

Le workflow `lighthouse.yml` tourne chaque dimanche 18 h UTC (non-bloquant, summary Markdown dans l'onglet Actions).

Le workflow `links.yml` vérifie chaque dimanche à 19:00 UTC les liens externes du build avec lychee (config `lychee.toml`, non-bloquant, rapport dans le summary du run).

Les mises à jour de dépendances npm sont gérées via **Dependabot** (`.github/dependabot.yml`) — PRs groupées chaque lundi matin.

## Conventions

- **Commits** : petits commits ciblés, messages en français, sans emoji (ex. `docs : aligne le README sur la stack Astro`)
- **Design tokens** : ne jamais éditer `tokens.css` ni `design.md` manuellement — passer par `brand-colors.ts` et les scripts de génération
- **OG images** : rendues par les endpoints `src/pages/og/` (satori + resvg, gabarits dans `src/lib/og-templates.ts`) — carte de marque unique, servie sur toutes les pages
- **Funnel** : offre B2B exclusivement via structures porteuses — pas de direct-to-parent dans le wording

## Licence

© 2026 Andy Zébus – pxlc. Voir [LICENSE](LICENSE).
