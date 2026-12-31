// Le jour d'un document, tel que l'accueil du format S le dit (31/12/2026).

/** « Aujourd’hui », « Hier », « 28 décembre », avec l'année si ce n'est pas celle-ci. */
export function jourDe(ms, langue, maintenant = new Date()) {
  const date = new Date(ms)
  const jour = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000
  const ecart = jour(date) - jour(maintenant)
  const texte =
    ecart === 0 || ecart === -1
      ? new Intl.RelativeTimeFormat(langue, { numeric: 'auto' }).format(ecart, 'day')
      : new Intl.DateTimeFormat(langue, {
          day: 'numeric',
          month: 'long',
          ...(date.getFullYear() === maintenant.getFullYear() ? {} : { year: 'numeric' }),
        }).format(date)
  return texte.charAt(0).toLocaleUpperCase(langue) + texte.slice(1)
}
