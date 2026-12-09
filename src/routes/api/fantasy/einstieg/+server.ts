import { holeFantasyDienste } from '../../../../lib/server/dienste.ts';
import { getFantasyEinstieg } from '../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getFantasyEinstieg(holeFantasyDienste(), e);
