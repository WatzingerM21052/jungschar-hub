import { resolve } from '$app/paths';
import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

// Alte Login-Adresse (Design-Runde B2): Lesezeichen und alte Links auf
// /anmelden landen auf /einloggen. Mit `ssr = false` läuft `load` nur im
// Browser, der Prerender schreibt für diese Route bloß die leere Hülle.
export const load: PageLoad = () => {
	redirect(307, resolve('/einloggen'));
};
