<script lang="ts">
	import { aktionsBild, bildSrc, type AktionsMotiv } from '#lib/bilder.ts';
	import type { EigenesBild } from '#lib/eigenesBild.ts';

	/*
	 * Titelbild einer Aktion (Rework P10, Brief §9.2): ein Format je Stelle,
	 * damit Karten und Detail überall gleich aussehen. Auf Karten 3:2, im Detail
	 * 16:9 (ab 760 px als flaches Band 3:1, sonst wäre das Bild am PC höher als
	 * das Fenster). Reine Dekoration, darum ohne Alternativtext. Lädt das Bild
	 * nicht, bleibt die helle Farbfläche stehen.
	 */
	let {
		motiv,
		form = 'karte'
	}: { motiv?: AktionsMotiv | EigenesBild; form?: 'karte' | 'detail' | 'klein' } = $props();
</script>

<img
	class={['aktionsbild', form]}
	src={bildSrc(aktionsBild(motiv), form === 'detail' ? 'gross' : 'klein')}
	alt=""
	width="600"
	height="400"
	loading={form === 'detail' ? 'eager' : 'lazy'}
	decoding="async"
/>

<style>
	.aktionsbild {
		display: block;
		width: 100%;
		max-width: none;
		height: auto;
		object-fit: cover;
		object-position: center 62%;
		background: var(--akzent-hell);
	}
	/* Dunkel (Sichtung 8.12.): Die Bilder sind taghell und wirkten grell auf dem
	   Nachtblau, darum gedämpft. Auf Papier (Anschlagbrett) bleiben sie wie hell. */
	:global(:root[data-modus='dunkel']) .aktionsbild {
		filter: brightness(0.78) saturate(1.12);
	}
	:global(:root[data-modus='dunkel'] .hell-bleiben) .aktionsbild {
		filter: none;
	}
	.karte {
		aspect-ratio: 3 / 2;
	}
	.detail {
		aspect-ratio: 16 / 9;
		object-position: center 72%;
		border-radius: var(--radius-gross);
	}
	@media (min-width: 760px) {
		.detail {
			aspect-ratio: 3 / 1;
		}
	}
	/* Kleines Vorschaubild, z. B. in der Kopfkarte der Leitungsansicht. */
	.klein {
		width: 96px;
		aspect-ratio: 3 / 2;
		border-radius: var(--radius-mittel);
		flex: none;
	}
</style>
