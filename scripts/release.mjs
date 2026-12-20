#!/usr/bin/env node
/**
 * scripts/release.mjs
 * Sortie d'une PR en une commande : attend la CI, fusionne en squash, attend
 * le déploiement Cloudflare (Workers Builds) du commit de fusion, puis vérifie la prod.
 *
 *   npm run release -- 254      (numéro de PR)
 *   npm run release             (PR de la branche courante)
 *
 * Étapes :
 *   1. checks de la PR, sur sa tête : « build » (workflow CI) et la
 *      prévisualisation « Workers Builds » doivent être verts (15 min max) ;
 *   2. gh pr merge --squash --delete-branch ;
 *   3. git fetch origin main — le commit de fusion est lu sur origin/main,
 *      puis bascule sur main (ff-only) si elle n'est pas occupée par un autre
 *      worktree — sinon la branche courante est conservée ;
 *   4. check « Workers Builds » du commit de fusion (build et déploiement par
 *      l'intégration Git de Cloudflare) : poll 10 s, 10 min max, doit finir
 *      en succès ;
 *   5. prod : chaque <loc> du sitemap répond 200 avec un canonical égal à
 *      l'URL, et la liste des URLs est celle du build local (dist) s'il existe ;
 *      l'accueil porte les en-têtes de public/_headers (sinon Cloudflare ne
 *      les a pas lus) et /propos/ répond par une 301 vers /a-propos/
 *      (dist/_redirects) ;
 *   6. IndexNow : soumet les pages dont le lastmod porte le commit de fusion
 *      (scripts/indexnow.mjs) — jamais bloquant, `npm run indexnow -- --all`
 *      pour tout resoumettre.
 *
 * Rien de destructif : pas de force, pas de suppression locale. Exit 1 au
 * premier écart, avec la raison.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { submitIndexNow } from './indexnow.mjs'

const SITE = 'https://pxlc.fr'
const CI_CHECK = 'build'
const DEPLOY_CHECK = 'Workers Builds'

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...opts }).trim()
const runLive = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' })
const json = (cmd, args) => JSON.parse(run(cmd, args))
const fail = (msg) => { console.error(`\nrelease: ✗ ${msg}`); process.exit(1) }
const step = (msg) => console.log(`\n→ ${msg}`)

const parseLocs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]).sort()

const main = async () => {
  // Numéro de PR : argument, sinon la PR de la branche courante.
  let pr = process.argv[2]
  if (!pr) {
    try { pr = String(json('gh', ['pr', 'view', '--json', 'number']).number) }
    catch { fail('aucune PR pour la branche courante — passer le numéro : npm run release -- <n>') }
  }
  const { title, state, headRefName, headRefOid } = json('gh', ['pr', 'view', pr, '--json', 'title,state,headRefName,headRefOid'])
  if (state !== 'OPEN') fail(`PR #${pr} n'est pas ouverte (${state})`)
  console.log(`PR #${pr} — ${title} (${headRefName})`)

  step('Checks de la PR')
  // La CI GitHub et la prévisualisation Cloudflare bloquent toutes deux : une
  // prévisualisation en échec annonce un build de production en échec.
  const required = [CI_CHECK, DEPLOY_CHECK]
  const pick = (checks, name) => checks.find(c => c.name === name || c.name.startsWith(`${name}:`)) ?? null
  let found = []
  for (let i = 0; i < 90; i++) {
    const { check_runs: checks } = json('gh', ['api', `repos/{owner}/{repo}/commits/${headRefOid}/check-runs`])
    found = required.map(name => [name, pick(checks, name)])
    if (found.every(([, c]) => c?.status === 'completed')) break
    if (i % 6 === 0) console.log(`  ${found.map(([n, c]) => `${n} : ${c ? c.status : 'pas encore planifié'}`).join(' · ')}…`)
    await sleep(10_000)
  }
  for (const [name, c] of found) {
    if (c?.conclusion !== 'success') fail(`« ${c?.name ?? name} » : ${c?.conclusion ?? 'non terminé'}${c ? ` — ${c.details_url}` : ''} — rien n'a été fusionné`)
    console.log(`  ✓ ${c.name}`)
  }

  step('Fusion en squash')
  try { runLive('gh', ['pr', 'merge', pr, '--squash', '--delete-branch']) }
  catch {
    // L'étape locale de gh échoue quand main est occupé par un autre worktree
    // alors que la fusion distante a abouti : on tranche sur l'état réel.
    if (json('gh', ['pr', 'view', pr, '--json', 'state']).state !== 'MERGED') fail('fusion refusée')
    console.log('  fusion distante confirmée malgré l\'erreur locale de gh')
  }

  step('Commit de fusion')
  // Checkout de main tenté, abandonné si un autre worktree l'occupe : la
  // fusion distante a abouti, seul l'état local diffère.
  runLive('git', ['fetch', 'origin', 'main'])
  const sha = run('git', ['rev-parse', 'origin/main'])
  console.log(`  ${sha.slice(0, 7)} ${run('git', ['log', '-1', '--format=%s', sha])}`)
  try {
    run('git', ['checkout', '-q', 'main'], { stdio: ['ignore', 'pipe', 'pipe'] })
    runLive('git', ['merge', '--ff-only', '-q', sha])
  } catch {
    console.log('  main occupée par un autre worktree : branche courante conservée')
  }

  step(`Check « ${DEPLOY_CHECK} » du commit de fusion`)
  // Le check apparaît quand Cloudflare reçoit le push, puis se termine une
  // fois le Worker publié.
  let deploy = null
  for (let i = 0; i < 60; i++) {
    const { check_runs: checks } = json('gh', ['api', `repos/{owner}/{repo}/commits/${sha}/check-runs`])
    deploy = checks.find(c => c.name.startsWith(DEPLOY_CHECK)) ?? null
    if (deploy?.status === 'completed') break
    if (i % 6 === 0) console.log(`  ${deploy ? deploy.status : 'pas encore planifié'}…`)
    await sleep(10_000)
  }
  if (!deploy) fail(`aucun check « ${DEPLOY_CHECK} » en 10 min — l'intégration Git de Cloudflare est-elle active ?`)
  if (deploy.status !== 'completed') fail(`« ${deploy.name} » toujours en cours après 10 min — ${deploy.details_url}`)
  if (deploy.conclusion !== 'success') fail(`« ${deploy.name} » : ${deploy.conclusion} — journal : ${deploy.details_url}`)
  console.log(`  ✓ ${deploy.name}`)

  step('Vérification de la prod')
  const sitemapRes = await fetch(`${SITE}/sitemap-0.xml`, { cache: 'no-store' })
  if (!sitemapRes.ok) fail(`sitemap-0.xml : HTTP ${sitemapRes.status}`)
  const locs = parseLocs(await sitemapRes.text())

  if (existsSync('dist/sitemap-0.xml')) {
    const local = parseLocs(readFileSync('dist/sitemap-0.xml', 'utf8'))
    if (local.join('\n') !== locs.join('\n')) {
      console.error(`  local : ${local.join(', ')}\n  prod  : ${locs.join(', ')}`)
      fail('le sitemap servi ne correspond pas au build local (dist) — build à refaire ?')
    }
  }

  const rows = []
  let ok = true
  for (const loc of locs) {
    const res = await fetch(loc, { cache: 'no-store', redirect: 'manual' })
    const html = res.ok ? await res.text() : ''
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? null
    const good = res.status === 200 && canonical === loc
    ok &&= good
    rows.push(`  ${good ? '✓' : '✗'} ${loc.replace(SITE, '') || '/'}  HTTP ${res.status}${canonical === loc ? '' : `  canonical=${canonical}`}`)
  }
  console.log(rows.join('\n'))
  if (!ok) fail('au moins une page de prod ne répond pas comme attendu')

  const home = await fetch(`${SITE}/`, { cache: 'no-store' })
  if (home.headers.get('x-content-type-options') !== 'nosniff') fail('en-têtes de public/_headers absents de la prod')
  console.log('  ✓ en-têtes HTTP de public/_headers servis')

  const old = await fetch(`${SITE}/propos/`, { cache: 'no-store', redirect: 'manual' })
  if (old.status !== 301 || old.headers.get('location') !== '/a-propos/') fail(`/propos/ : HTTP ${old.status} → ${old.headers.get('location')} (attendu 301 → /a-propos/, dist/_redirects)`)
  console.log('  ✓ redirections 301 de dist/_redirects servies')

  step('IndexNow')
  await submitIndexNow({ since: run('git', ['log', '-1', '--format=%cI', sha]) })

  console.log(`\nrelease: ✓ PR #${pr} fusionnée, déployée et vérifiée (${locs.length} URLs)`)
}

main().catch((err) => { console.error(err); process.exit(2) })
