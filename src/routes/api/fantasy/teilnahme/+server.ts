import { holeFantasyDienste } from '../../../../lib/server/dienste.ts';
import { postFantasyTeilnahme } from '../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = (e) => postFantasyTeilnahme(holeFantasyDienste(), e);
