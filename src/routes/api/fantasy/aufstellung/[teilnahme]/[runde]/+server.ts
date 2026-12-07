import { holeFantasyDienste } from '../../../../../../lib/server/dienste.ts';
import { getFantasyAufstellung } from '../../../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getFantasyAufstellung(holeFantasyDienste(), e);
