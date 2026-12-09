import { holeDb } from '../../../lib/server/db/index.ts';
import { holeFantasyDienste } from '../../../lib/server/dienste.ts';
import { getSitzung } from '../../../lib/server/sitzung/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) =>
	getSitzung(e, holeDb(), undefined, holeFantasyDienste().an);
