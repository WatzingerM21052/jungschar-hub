<script lang="ts">
	import UrkundeSeite from '#lib/components/minis/UrkundeSeite.svelte';
	import type { PageProps } from './$types';

	/*
	 * Dankesblatt eines ehemaligen Minis (Rework P9f2b, Spez. §3.4): seit der
	 * Entscheidung 28.11. die Urkunde zum Abschied, mit Wahl des Stils. Nur
	 * für ein eigenes Kind oder die Leitung und nur nach einem bestätigten
	 * Abschied; sonst ein neutraler Hinweis (ob es das Kind gibt, bleibt offen).
	 */
	let { data }: PageProps = $props();
</script>

{#key data.kindId}
	<UrkundeSeite kindId={data.kindId} anlass="abschied" nurAbschied />
{/key}
