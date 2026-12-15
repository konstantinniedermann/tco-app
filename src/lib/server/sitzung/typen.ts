// Dienst-Typ von `/api/sitzung`. Keine Schnittstellen-Datei: `dienste.ts` baut ihn zusammen.
import type { Db } from '../db/index.ts';

export type SitzungDienste = { db: Db; jetzt: () => Date; fantasyAn: boolean };
