/*
 * Schriftgröße für alle (24.12.): Jede feste Schriftgröße (px, rem, vw) wird
 * beim Bauen mit `--schrift` malgenommen, auch die Tokens `--text-*`. `em` und
 * Prozent folgen von selbst. Verkleinerte Vorschauen der Designs bleiben fest.
 */
const LAENGE = /(?<![\w.-])(\d*\.?\d+)(px|rem|vw)\b/g;

export const schriftGroesse = {
	postcssPlugin: 'schrift-groesse',
	Once(wurzel: import('postcss').Root) {
		if (/[\\/]components[\\/]designs[\\/]/.test(wurzel.source?.input.file ?? '')) return;
		wurzel.walkDecls(/^(font-size|--text-[\w-]+)$/, (d) => {
			if (!d.value.includes('--schrift'))
				d.value = d.value.replace(LAENGE, 'calc($1$2 * var(--schrift, 1))');
		});
	}
};
