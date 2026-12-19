<script lang="ts">
	import { asset } from '$app/paths';
	import { rezeptBildPfad } from '#lib/bilder.ts';
	import { rezeptBild, type Rezept } from '#lib/demo/rezepte.ts';

	/*
	 * Bild eines Rezepts (E2c): Illustration je Art aus der Bildwelt, bis eigene
	 * Fotos mit dem Server kommen. Dekoration (`alt=""`), der Name steht daneben.
	 * Im Dunkeln gedämpft wie die Aktionsbilder.
	 */
	let {
		rezept,
		form = 'karte'
	}: {
		rezept: Pick<Rezept, 'name' | 'mahlzeiten' | 'bild'>;
		form?: 'karte' | 'kopf' | 'mini';
	} = $props();
</script>

<img
	class={['rezeptbild', form]}
	src={asset(rezeptBildPfad(rezeptBild(rezept)))}
	alt=""
	width="320"
	height="200"
	loading={form === 'kopf' ? 'eager' : 'lazy'}
	decoding="async"
/>

<style>
	.rezeptbild {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		background: var(--akzent-hell);
	}
	.kopf {
		aspect-ratio: 16 / 5;
		max-height: 340px;
		object-position: center 72%;
		border-radius: var(--radius-gross);
	}
	.mini {
		aspect-ratio: 1;
		object-position: center 75%;
	}
	@media (max-width: 599px) {
		.kopf {
			aspect-ratio: 16 / 10;
		}
	}
	:global(:root[data-modus='dunkel']) .rezeptbild {
		filter: brightness(0.8) saturate(0.9);
	}
</style>
