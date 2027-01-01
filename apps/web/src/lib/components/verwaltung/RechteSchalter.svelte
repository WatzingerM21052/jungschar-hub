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
	import Erklaerung from '#lib/components/Erklaerung.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Schalter from '#lib/components/Schalter.svelte';

	/*
	 * Je Recht einer Gruppenleitung ein Schalter, „an“ heißt: Die Person darf das.
	 * Symbol und Titel genügen, was genau dazugehört, steht im ⓘ. So passt alles
	 * ohne Scrollen auf ein Handy.
	 */
	let {
		erlaubt = $bindable(),
		rechte = GL_RECHTE,
		folgen = {}
	}: {
		erlaubt: Erlaubt;
		rechte?: typeof GL_RECHTE;
		/** Was das Wegnehmen auslöst, steht direkt unter dem Schalter. */
		folgen?: Partial<Record<GlRecht, string>>;
	} = $props();
	const uid = $props.id();
</script>

<div class="immer">
	<Icon name="eye" groesse={18} />
	<span>Ansehen geht immer</span>
	<Erklaerung titel="Rechte">
		<dl>
			{#each rechte as r (r.recht)}
				<div>
					<dt>{r.titel}</dt>
					<dd>{r.text}</dd>
				</div>
			{/each}
		</dl>
	</Erklaerung>
</div>
<div class="schalter">
	{#each rechte as r (r.recht)}
		<Schalter
			id="recht-{uid}-{r.recht}"
			label={r.titel}
			icon={r.icon}
			dicht
			beschriebenVon={folgen[r.recht] ? `folge-${uid}-${r.recht}` : undefined}
			bind:an={erlaubt[r.recht]}
		/>
		{#if folgen[r.recht]}
			<p class="folge" id="folge-{uid}-{r.recht}">
				<Icon name="triangle-alert" groesse={16} />{folgen[r.recht]}
			</p>
		{/if}
	{/each}
</div>

<style>
	.immer {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
	.schalter {
		display: grid;
		width: 100%;
	}
	.folge {
		display: flex;
		align-items: center;
		gap: var(--abstand-2);
		margin: 0 0 var(--abstand-2);
		color: var(--warnung);
		font-size: var(--text-klein);
		font-weight: 700;
	}
	dl {
		display: grid;
		gap: var(--abstand-2);
		margin: 0;
	}
	dt {
		font-weight: 700;
	}
	dd {
		margin: 0;
		color: var(--text-leise);
		font-size: var(--text-klein);
	}
</style>
