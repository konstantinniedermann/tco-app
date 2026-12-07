import { holeFantasyDienste } from '../../../../lib/server/dienste.ts';
import { getFantasySpieler } from '../../../../lib/server/fantasy/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getFantasySpieler(holeFantasyDienste(), e);
