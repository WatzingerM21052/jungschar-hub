import type { Rule } from 'postcss';

/*
 * Papier ist immer hell (Design-Audit, H-DRU-02; ohne Umschalten seit 24.12.):
 * Alle Regeln für Dunkel und für die Tageszeit gelten nur am Bildschirm. Dieses
 * kleine PostCSS-Plugin setzt sie beim Bauen in `@media screen`. So muss die App
 * beim Drucken nichts umstellen, und am Bildschirm flackert nichts.
 */
const LICHT = /\[data-modus=['"]?dunkel|:root\S*\[data-tageszeit/;

export const nurBildschirm = {
	postcssPlugin: 'nur-bildschirm',
	Once(wurzel: import('postcss').Root, { AtRule }: import('postcss').Helpers) {
		const regeln: Rule[] = [];
		wurzel.walkRules((r) => {
			// „Nicht dunkel“ stimmt auf Papier immer und bleibt, wie es ist.
			if (LICHT.test(r.selector.replace(/:not\([^)]*\)/g, ''))) regeln.push(r);
		});
		for (const r of regeln) {
			const huelle = new AtRule({ name: 'media', params: 'screen', source: r.source });
			r.replaceWith(huelle);
			huelle.append(r);
		}
	}
};
