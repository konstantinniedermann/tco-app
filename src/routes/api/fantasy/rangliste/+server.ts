import { holeFantasyDienste } from '../../../../lib/server/dienste.ts';
import { getFantasyRangliste } from '../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getFantasyRangliste(holeFantasyDienste(), e);
