<script lang="ts" module>
	import { GL_RECHTE, type GlRecht } from '#lib/verwaltung/modell.ts';

	export type Erlaubt = Record<GlRecht, boolean>;
	export const erlaubtAus = (entzogen: readonly GlRecht[] = []): Erlaubt =>
		Object.fromEntries(
			GL_RECHTE.map((r) => [r.recht, !entzogen.includes(r.recht)])
		) as unknown as Erlaubt;
	export const entzogenAus = (erlaubt: Erlaubt): GlRecht[] =>
		GL_RECHTE.map((r) => r.recht).filter((r) => !erlaubt[r]);
</script>

<script lang="ts">
	import Schalter from '#lib/components/Schalter.svelte';

	/* Je Recht einer Gruppenleitung ein Schalter, „an“ heißt: Die Person darf das. */
	let {
		erlaubt = $bindable(),
		rechte = GL_RECHTE
	}: { erlaubt: Erlaubt; rechte?: typeof GL_RECHTE } = $props();
	const uid = $props.id();
</script>

<p class="satz">Nimm nur weg, was gerade nicht klappt. Ansehen bleibt immer erlaubt.</p>
<div class="schalter">
	{#each rechte as r (r.recht)}
		<Schalter
			id="recht-{uid}-{r.recht}"
			label={r.titel}
			beschreibung={r.text}
			bind:an={erlaubt[r.recht]}
		/>
	{/each}
</div>

<style>
	.satz {
		margin: 0 0 var(--abstand-1);
		color: var(--text);
	}
	/* Die letzte Zeile braucht keine Linie darunter, die Knöpfe folgen. */
	.schalter {
		display: grid;
		width: 100%;
	}
</style>
