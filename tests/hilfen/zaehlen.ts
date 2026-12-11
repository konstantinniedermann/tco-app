// Testhilfe: zählt die Abfragen, die ein Aufruf an die Datenbank schickt (#116).
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '../../src/lib/server/db/schema.ts';
import type { Db } from '../../src/lib/server/db/index.ts';

export function zaehlendeDb(db: Db): { db: Db; anzahl: () => number; zuruecksetzen: () => void } {
	let n = 0;
	// Gleiche Verbindung und gleiches Schema wie `db`; nur der Logger kommt dazu.
	const gezaehlt = drizzle(db.$client, { schema, logger: { logQuery: () => n++ } }) as Db;
	return { db: gezaehlt, anzahl: () => n, zuruecksetzen: () => (n = 0) };
}
