import { holeFantasyDienste } from '../../../../lib/server/dienste.ts';
import { postFantasyAufstellung } from '../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = (e) => postFantasyAufstellung(holeFantasyDienste(), e);
