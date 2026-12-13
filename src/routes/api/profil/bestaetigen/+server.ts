import { holeProfilDienste } from '../../../../lib/server/dienste.ts';
import { postBestaetigen } from '../../../../lib/server/profil/schnittstellen.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = (e) => postBestaetigen(holeProfilDienste(), e);
