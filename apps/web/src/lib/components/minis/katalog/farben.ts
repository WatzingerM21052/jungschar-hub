/**
 * Liturgische Farben als CSS-Variablen für Titelblatt, Buchrücken, Band und
 * Wochenstrich (Rework P9c, Spez. §5). Werte und Kontraste stehen in
 * `lib/design/tokens.css` (--liturgie-*). Weiß ist Gold/Creme mit dunkler
 * Schrift und Goldrand, nie Weiß auf Weiß.
 */
import { zeitFarbe, type LiturgischeFarbe, type Zeit } from '../../../minis/kirchenjahr';

const dunkel = (farbe: string) =>
	`--l-flaeche: var(--liturgie-${farbe}); --l-verlauf: color-mix(in srgb, var(--liturgie-${farbe}) 78%, #000); --l-text: var(--liturgie-${farbe}-text); --l-strich: var(--liturgie-${farbe}); --l-rand: var(--liturgie-${farbe});`;

const stile: Record<LiturgischeFarbe, string> = {
	violett: dunkel('violett'),
	gruen: dunkel('gruen'),
	rot: dunkel('rot'),
	weiss:
		'--l-flaeche: var(--liturgie-weiss-hell); --l-verlauf: var(--liturgie-weiss-tief); --l-text: var(--liturgie-weiss-text); --l-strich: var(--liturgie-weiss); --l-rand: var(--liturgie-weiss-rand);'
};

/** Inline-Stil mit den Farb-Variablen der Zeit (`--l-flaeche`, `--l-text` …). */
export const farbStil = (z: Zeit): string => stile[zeitFarbe[z]];
