// Dienst-Typ der Schnittstellen zu TCO Fantasy. Keine Schnittstellen-Datei: Der Zusammenbau der
// Dienste holt ihn von hier. `an` ist der Schalter `FANTASY=an`.
import type { Db } from '../db/index.ts';

export type FantasyDienste = { db: Db; jetzt?: () => Date; an: boolean };
