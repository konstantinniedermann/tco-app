// Das Geburtsdatum liegt als ISO `JJJJ-MM-TT` vor; Profil und Verwaltung zeigen es als TT.MM.JJJJ.

/** `'1980-02-01'` → `'01.02.1980'`; kein Datum → `''`. */
export function geburtsdatumText(iso: string | null): string {
	if (iso === null) return '';
	const [jahr, monat, tag] = iso.split('-');
	return `${tag}.${monat}.${jahr}`;
}
