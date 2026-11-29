// Source unique des données d'identité légale (NAP + immatriculations) et du
// lien de rendez-vous. Les mêmes valeurs alimentent le JSON-LD
// (src/lib/schema.ts), la page des mentions légales, le chrome du site et la
// plaquette : toute divergence casse la cohérence NAP avec la fiche Google
// Business Profile, d'où la source unique : aucune de ces valeurs ne doit
// être écrite en dur ailleurs.
export const IDENTITY = {
  legalName: 'Andy Zébus - Entrepreneur Individuel',
  brandName: 'PXLC',
  // Nom long, identique à celui de la page LinkedIn : alternateName du WebSite.
  brandAlternateName: 'PXLC - Soutien à la parentalité',
  siret: '813 793 528 00031',
  siren: '813 793 528',
  rcsCity: 'Pointe-à-Pitre',
  ape: '70.21Z',
  apeLabel: 'Conseil en relations publiques et communication',
  email: 'contact@pxlc.fr',
  // Format E.164 pour les liens tel: et le JSON-LD.
  telephone: '+590690717618',
  telephoneDisplay: '0690 71 76 18',
  // Forme internationale affichée (page contact, plaquette).
  telephoneDisplayIntl: '+590 690 71 76 18',
  // Lien de prise de rendez-vous : conversion primaire unique du site (header,
  // footer, menu mobile, pages, mentions légales, plaquette). Le site affiche le
  // lien court pxlc.fr/rdv/, redirigé vers bookingTarget (astro.config.mjs) :
  // si l'outil change, c'est bookingTarget et seulement lui — puis
  // `npm run plaquette` pour régénérer le PDF. Cal.com (Cal.com, Inc., San
  // Francisco), rendez-vous « Premier échange » de 20 min.
  bookingUrl: 'https://pxlc.fr/rdv/',
  bookingUrlDisplay: 'pxlc.fr/rdv',
  bookingTarget: 'https://cal.com/azebus/rdv',
  address: {
    street: '8 Résidence la familiale, rue Man Manigard Alfred, Dugazon',
    postalCode: '97139',
    locality: 'Les Abymes',
    region: 'Guadeloupe',
    country: 'FR',
  },
  // Lien de partage de la fiche Google Business Profile (hasMap du JSON-LD :
  // la carte du lieu) et coordonnées du point de la fiche.
  mapsUrl: 'https://share.google/JrhoZhRDIUfh5E9mj',
  // Entité Knowledge Graph de la fiche (kgmid) : URL finale et stable, sans
  // redirection ni paramètre de session, pour le sameAs du JSON-LD.
  knowledgeGraphUrl: 'https://www.google.com/search?kgmid=/g/11_0nzhrxx',
  geo: { latitude: 16.1496296, longitude: -61.39705 },
  // Horaires publiés sur la fiche Google Business Profile (relevés le
  // 06/09/2026) : lundi à vendredi, fermé le week-end. Format HH:MM attendu
  // par schema.org (opens / closes).
  openingHours: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    opens: '08:00',
    closes: '17:00',
  },
  // Première année de la mention « © 2015–… » du pied de page, reprise par le
  // copyrightYear du JSON-LD. Le titulaire des droits est Andy Zébus (section
  // « Propriété intellectuelle » des mentions légales).
  copyrightSince: 2015,
} as const

/** Mention RCS publiée, ex. « Pointe-à-Pitre 813 793 528 ». */
export const RCS_MENTION = `${IDENTITY.rcsCity} ${IDENTITY.siren}`

/**
 * Formes compactes des immatriculations, pour le JSON-LD : les référentiels
 * attendent une chaîne sans séparateur. Les mentions légales gardent la forme
 * espacée d’IDENTITY — même source, deux rendus.
 */
export const SIRET_COMPACT = IDENTITY.siret.replace(/ /g, '')
export const SIREN_COMPACT = IDENTITY.siren.replace(/ /g, '')
