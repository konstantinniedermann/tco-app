// Ziel nach dem Bestätigen der Angaben (FR-02): Wer vor dem Bestätigen eine Seite öffnen wollte,
// kommt danach dorthin. Das Ziel steht als `?weiter=…` in der Adresse, nie im Gerätespeicher (DS-03).

const START = '/';

/**
 * Das Ziel aus der Adresse: nur Pfade der eigenen App samt Suchteil. Alles andere (fremde Adresse,
 * kaputt, die Seite «Stimmen deine Angaben?» selbst) ist die Startseite.
 */
export function leseWeiter(url: {
	readonly origin: string;
	readonly searchParams: Pick<URLSearchParams, 'get'>;
}): string {
	const roh = url.searchParams.get('weiter');
	if (roh === null || !roh.startsWith('/')) return START;
	let ziel: URL;
	try {
		ziel = new URL(roh, url.origin);
	} catch {
		return START;
	}
	// `//…` wäre als Adresse wieder ein fremder Server, auch wenn es erst beim Auflösen entsteht.
	if (ziel.origin !== url.origin || ziel.pathname.startsWith('//')) return START;
	if (ziel.pathname === '/angaben') return START;
	return ziel.pathname + ziel.search;
}

/**
 * Hängt das Ziel an eine Seite an, die vor dem Bestätigen offen ist; die Startseite fällt weg. Der
 * Typ bleibt der Pfad, damit `resolve` die Seite prüft.
 */
export function mitWeiter<P extends string>(pfad: P, weiter: string): P {
	return weiter === START ? pfad : (`${pfad}?weiter=${encodeURIComponent(weiter)}` as P);
}
