# PXLC — Règles brand

> Généré automatiquement par `scripts/export-design.mjs` — extrait de
> `design.md` (règles seules), importé par `CLAUDE.md`. Tokens, palette et
> classes CSS : voir `design.md` ou `src/styles/tokens.css`.

## Règles brand

### Copy

- Voix 1ère personne « je » — « je » porte les verbes d'action (j'anime, j'accompagne) ; « PXLC » est un nom de marque, jamais sujet d'un verbe d'action dans le copy page (exception : la mission verbatim)
- 3e personne (« Andy Zébus (PXLC) accompagne… ») réservée aux meta/OG, mentions légales et documents qui engagent l'entité (devis, conventions, factures)
- Pas d'emoji, nulle part
- **Vocabulaire interdit** : addiction, désintoxication, détox numérique, coach, expert, innovant, révolutionnaire — fondement : avis HCSP du 08/03/2021, la MILDECA préfère « usage problématique des écrans » ; utiliser ce terme
- **Termes naked** (sans guillemets ni traduction) : HCSP, SESSAD, TND, hyperfocus
- Espaces insécables avant `!`, `?`, `:`, `;`, `»` et entre nombre + unité (`48 h`, `20 min`, `100 €`)
- Chiffres en numéraux sauf en début de phrase
- `Parent-Écran-Enfant` au singulier, avec majuscules et traits d'union — jamais « Parents-Écran-Enfant »
- Ne jamais écrire « fondateur », « créateur » ni « gérant » de PXLC (entreprise individuelle, pas de mandat social) — en meta/OG, alt et attributions : « Andy Zébus (PXLC) » ; dans les documents qui engagent l'entité : « Andy Zébus, entrepreneur individuel (EI) »
- Nommer les clients : terme générique « les structures » — le mot que les acheteurs publics emploient pour eux-mêmes, écoles et centres socioculturels compris (consultation CCAS de Pointe-à-Pitre, 2026). « les lieux qui accueillent des familles » sert de périphrase de variation, jamais de terme canonique : « lieu d'accueil » renvoie au LAEP. En adresse directe, nommer le lieu (« votre médiathèque ») ou « votre structure »
- Mission en une phrase : « PXLC accompagne les familles autour des écrans. »
- Cadre réglementaire : toujours citer HCSP 2019-2020 · HAS 2020 ensemble
- Toute affirmation santé/usage des écrans doit être sourcée depuis docs/references/ (document + section) — ne jamais inventer un chiffre ou une recommandation

### Positionnement B2B

- **Principe** : intervenir dans les lieux qui accueillent déjà des familles — le lieu apporte le public, j'apporte l'atelier et le cadre
- **Clients** = les structures qui accueillent déjà des familles : médiathèques et collectivités, centres sociaux et espaces de vie sociale, écoles et centres socioculturels, CCAS et dispositifs de réussite éducative, LAEP, SESSAD, IME, CMPP, CAMSP, dispositifs CLAS — les familles sont bénéficiaires, pas clients directs
- **Posture** : partenaire institutionnel — jamais coach, expert ou gadget
- **Jeu vidéo** = outil de médiation légitime — jamais un problème à résoudre
- **Différenciateur** : seul pont entre 3 mondes — culture joueur / cadre du soin / langage institutionnel

### Les 3 casquettes (ancres de légitimité)

1. **Organisateur esport** — Plus de 6 ans sur la scène esport guadeloupéenne, Destreland Gaming Cup. Connaissance de la communauté joueurs de l'intérieur.
2. **Médiateur formé** — Formateur Simplon Outre-Mer 2021-2022. Travail dans le cadre HCSP · HAS.
3. **Conseil institutionnel** — Affaires européennes et numérique THD, Région Guadeloupe. Parle le langage des projets de service.

### Nommage des composants

- **`Pxlc*`** — primitives de marque réutilisables partout : `PxlcLinkout`, `PxlcLockup`, `PxlcLogotype`, `PxlcMark`, `PxlcMarkSeparator`
- **`Site*`** — chrome du site (présent sur toutes les pages) : `SiteBreadcrumb`, `SiteFooter`, `SiteHead`, `SiteHeader`, `SiteMobileMenu`
- **Sans préfixe** — sections de page, blocs de contenu et utilitaires autonomes : `CitationBlock`, `CommuneMap`, `HeroSection`, `MethodGrid`, `PlaquettePage`, `SessadCase`, `ThemeToggle`
- Deux mots minimum par nom (évite les collisions avec de futurs éléments HTML natifs)

### Visuel

- Coral max **5 %** des pixels par page ou image — exception : le logotype lui-même (le mot « enfants »), qu’on ne redimensionne jamais pour tenir la règle ; elle vaut pour tout le reste
- Un seul CTA primaire par section
- Jamais de texte blanc sur fond coral — utiliser `--on-child`
- Pas de gradients, pas d'emoji en iconographie
- **Typographie** : tailles de texte via l'échelle `--fs-title-1|2|3`, `--fs-lead`, `--fs-body`, `--fs-body-sm`, `--fs-small`, `--fs-label`, `--fs-ui` (avec `--lh-*` / `--ls-*`) — un seul title-1 par page, jamais de taille de titre locale
- **Logo** (logotype de novembre 2026, sans symbole) : « pxlc » | « parents » « enfants » « et les écrans », Bricolage Grotesque vectorisé — tracés dans `src/lib/logo-geometry.ts`, couleurs `--logo-ink`, `--logo-parents`, `--logo-enfants`, `--logo-ecrans`. La hiérarchie porte le message : l'humain (gras, en couleur) passe avant le numérique (léger, en gris). Ne jamais retaper le logo dans une police, égaliser les trois mots, intervertir les couleurs de « parents » et « enfants », déformer, ombrer ni pivoter (seul le filigrane, −8°, 8 % en clair / 18 % en sombre). Zone de protection : la hauteur du « x » de « pxlc »
- **Versions du logo** : complet (`PxlcLogotype`, `PxlcLockup` en lien vers l'accueil) dès qu'il tient sur 160 px de large ; sinon le nom seul « pxlc » (`PxlcMark`, aussi en filigrane et en petite marque des cartes) ; avatar carré « pxlc » blanc sur bleu nuit pour le favicon, les icônes et le logo du JSON-LD (`npm run logo`). Les minuscules sont voulues : le nom légal reste PXLC dans le texte

### Tokens, thème et mouvement

- **Chaîne d'alias** : composant → token sémantique (`--surface`, `--ink`, `--parent`, `--line`…) → primitive `--pxlc-*`. Les primitives ne se lisent que dans `tokens.css` — `ds-lint` R14 (`primitive-directe`)
- **Thème** : une couleur qui change avec le thème est un `light-dark(clair, sombre)` dans `tokens.css`, jamais une surcharge `[data-theme="dark"] .composant`. Surface toujours sombre (pied de page, menu mobile, badge audience, couverture de la plaquette) : `color-scheme: dark` + les tokens habituels
- **Mouvement** : durées `--dur-*` et courbes `--ease-out` / `--ease-in-out` uniquement ; on anime transform, opacity, les couleurs et l'ombre, jamais la mise en page ni `all` ; toute animation a sa variante `prefers-reduced-motion: reduce` — `ds-lint` R15 (`motion-brute`)

### OG Images

- Générateur : endpoints `src/pages/og/*.png.ts` (satori + resvg via `src/lib/og-templates.ts`) — disponibles aussi en dev
- Carte de marque `/og/site.png` (logo + tagline), identique sur toutes les pages
- Couleurs depuis `src/lib/brand-colors.ts`, polices TTF vendorées dans `src/assets/og-fonts/`
