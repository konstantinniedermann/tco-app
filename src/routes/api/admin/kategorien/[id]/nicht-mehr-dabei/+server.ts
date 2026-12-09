import { holeMitteilungAdminDienste } from '../../../../../../lib/server/dienste.ts';
import { getNichtMehrDabei } from '../../../../../../lib/server/cm/verwaltung-schnittstellen.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = (e) => getNichtMehrDabei(holeMitteilungAdminDienste(), e);
