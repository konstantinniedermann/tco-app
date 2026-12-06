import { holeFantasyDienste } from '../../../lib/server/dienste.ts';
import { getFantasy } from '../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getFantasy(holeFantasyDienste(), e);
