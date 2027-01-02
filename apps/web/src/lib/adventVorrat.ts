/*
 * Vorrat für den Adventkalender (Entscheidung 0053). Je Art reicht er für vier
 * Jahre. Wer ergänzt, hängt immer ganze Jahrgänge an (siehe `JE_JAHR`), der Test
 * zählt nach. Ohne Spiele und Rezepte, die haben eigene Seiten.
 */
export type TuerInhalt = { text: string; loesung?: string };

const r = (text: string, loesung: string): TuerInhalt => ({ text, loesung });
const t = (text: string): TuerInhalt => ({ text });

export const raetsel: TuerInhalt[] = [
	r('Was wird beim Abtrocknen selber nass?', 'Das Handtuch.'),
	r('Ich habe einen Kopf und einen Fuß, aber keinen Körper. Was bin ich?', 'Ein Bett.'),
	r('Was geht durchs Fenster und zerbricht es nicht?', 'Das Licht.'),
	r('Je mehr man davon wegnimmt, desto größer wird es. Was ist das?', 'Ein Loch.'),
	r('Was hat viele Zähne und kann trotzdem nicht beißen?', 'Ein Kamm.'),
	r('Wer hat einen Hut, aber keinen Kopf?', 'Ein Pilz.'),
	r('Was gehört dir, wird aber von anderen öfter verwendet als von dir?', 'Dein Name.'),
	r('Welcher Schlüssel sperrt kein Schloss?', 'Der Notenschlüssel.'),
	r('Was hat Städte, aber keine Häuser, und Flüsse, aber kein Wasser?', 'Eine Landkarte.'),
	r('Was ist leicht wie eine Feder und doch hält es niemand lange?', 'Der Atem.'),
	r('Welcher Mann hat Angst vor der Sonne?', 'Der Schneemann.'),
	r('Was hängt an der Wand, hat Zeiger und zeigt doch auf niemanden?', 'Die Uhr.'),
	r('Ich werde kleiner, je länger ich leuchte. Was bin ich?', 'Eine Kerze.'),
	r('Was kommt einmal in der Minute, zweimal im Moment, aber nie in Tausend Jahren?', 'Das M.'),
	r('Welche Blumen wachsen im Winter am Fenster?', 'Eisblumen.'),
	r('Was hat einen Rücken, aber keinen Bauch, und Blätter, aber keinen Stamm?', 'Ein Buch.'),
	r('Was fällt und fällt und tut sich nie weh?', 'Der Schnee.'),
	r('Was steht draußen vor der Tür und geht beim Läuten nicht hinein?', 'Die Fußmatte.'),
	r('Was läuft ohne Füße?', 'Die Nase.'),
	r('Welcher Baum trägt Kugeln, die man nicht essen kann?', 'Der Christbaum.'),
	r('Was kann man nicht sehen, aber im Winter vor dem Mund?', 'Den Atem.'),
	r('Wie viele Kerzen brennen am dritten Adventsonntag?', 'Drei.'),
	r('Was wird größer, wenn man es teilt?', 'Die Freude.'),
	r('Was kannst du brechen, ohne es anzugreifen?', 'Ein Versprechen.')
];

export const gutes: TuerInhalt[] = [
	t('Sag heute jemandem, was du an ihm magst.'),
	t('Räum etwas auf, das gar nicht dir gehört.'),
	t('Ruf jemanden an, der sich über deine Stimme freut.'),
	t('Lass heute jemandem den Vortritt.'),
	t('Bedank dich bei jemandem, bei dem man es oft vergisst.'),
	t('Such ein Spielzeug aus, das du nicht mehr brauchst, und verschenk es.'),
	t('Schreib einen kleinen Zettel und versteck ihn unter einem Kopfpolster.'),
	t('Hilf heute beim Kochen oder beim Tischdecken.'),
	t('Setz dich in der Pause zu jemandem, der allein ist.'),
	t('Lass heute beim Streiten einmal den anderen ausreden.'),
	t('Zeichne ein Bild für Oma, Opa oder die Nachbarn.'),
	t('Leg heute das Handy weg, wenn jemand mit dir redet.'),
	t('Halt heute jemandem die Tür auf und lächle dazu.'),
	t('Frag jemanden: „Wie geht es dir?“ Und hör wirklich zu.'),
	t('Teil heute etwas Süßes.'),
	t('Mach heute eine Arbeit, ohne dass dich wer darum bittet.'),
	t('Wünsch heute drei Leuten einen schönen Tag.'),
	t('Entschuldige dich für etwas, das noch offen ist.'),
	t('Lies jemandem etwas vor.'),
	t('Heb auf dem Heimweg ein Stück Müll auf und wirf es weg.'),
	t('Lob heute jemanden vor anderen.'),
	t('Borg heute etwas her, das dir wichtig ist.'),
	t('Überleg mit deiner Familie, wem ihr heuer eine Freude machen könnt.'),
	t('Schreib eine Karte mit der Hand.')
];

export const wissen: TuerInhalt[] = [
	t('Advent kommt vom lateinischen „adventus“. Das heißt Ankunft.'),
	t('Den ersten Adventkranz soll 1839 Johann Hinrich Wichern in Hamburg aufgehängt haben.'),
	t('Am 4. Dezember schneidet man Barbarazweige. Mit Glück blühen sie zu Weihnachten.'),
	t('Der heilige Nikolaus war Bischof in Myra. Das liegt in der heutigen Türkei.'),
	t('Mit dem ersten Adventsonntag beginnt das neue Kirchenjahr.'),
	t('Violett ist im Advent die Farbe in der Kirche. Sie steht für Vorbereitung.'),
	t('Der dritte Adventsonntag heißt Gaudete. Das heißt: Freut euch!'),
	t('In der Rorate feiert man im Advent bei Kerzenlicht, oft ganz zeitig in der Früh.'),
	t('„Stille Nacht“ erklang zum ersten Mal 1818 in Oberndorf bei Salzburg.'),
	t('Das Friedenslicht wird jedes Jahr in Betlehem entzündet. Die Idee kam aus Oberösterreich.'),
	t('Betlehem heißt übersetzt „Haus des Brotes“.'),
	t('Franz von Assisi feierte 1223 in Greccio Weihnachten mit einer lebenden Krippe.'),
	t('Die heilige Lucia feiert man am 13. Dezember. Ihr Name kommt von „Licht“.'),
	t('In der Bibel stehen Ochs und Esel nicht bei der Krippe. Sie kamen erst später dazu.'),
	t('Die Bibel sagt nicht, wie viele Sterndeuter kamen. Sie nennt nur drei Geschenke.'),
	t('Die Sternsinger schreiben C+M+B. Das heißt „Christus mansionem benedicat“.'),
	t('C+M+B bedeutet: Christus segne dieses Haus.'),
	t('Schneesterne haben immer sechs Arme. Das liegt daran, wie sich Wasser beim Gefrieren ordnet.'),
	t('Rund um den 21. Dezember ist bei uns die längste Nacht des Jahres.'),
	t('In Italien bringt an vielen Orten die Befana am 6. Jänner die Geschenke.')
];

export const machMit: TuerInhalt[] = [
	t('Falte einen Stern aus Papier und häng ihn ans Fenster.'),
	t('Zünd mit deiner Familie eine Kerze an und seid eine Minute ganz still.'),
	t('Singt heute zusammen ein Adventlied. Falsch singen ist erlaubt.'),
	t('Such draußen drei Dinge, die im Winter schön sind.'),
	t('Schneid eine Schneeflocke aus Papier. Sechsmal falten, los geht’s.'),
	t('Erzählt euch beim Essen: Was war heuer euer schönster Tag?'),
	t('Mach einen Spaziergang im Dunkeln und zähl die Lichter.'),
	t('Bastle ein Geschenkband aus altem Zeitungspapier.'),
	t('Schau heute Abend in den Himmel. Findest du einen Stern?'),
	t('Bau eine kleine Krippe aus dem, was du daheim findest.'),
	t('Stell aus einem leeren Glas und buntem Papier ein Windlicht her.'),
	t('Denk dir eine Geschichte aus, in der ein Schneemann verreist.'),
	t('Schreib auf, wofür du heute dankbar bist. Drei Dinge genügen.'),
	t('Lern heute „Frohe Weihnachten“ in einer anderen Sprache.'),
	t('Dreht das Licht ab und erzählt euch im Dunkeln eine Geschichte.'),
	t('Häng den Vögeln Futter auf oder schau ihnen zu.'),
	t('Mal eine Karte, auf der nur ein einziges Wort steht.'),
	t('Frag jemand Älteren, wie Weihnachten früher war.'),
	t('Bastle aus einer Klopapierrolle einen Engel.'),
	t('Such dein Lieblingsfoto vom heurigen Jahr und zeig es wem.')
];

export const nikolaus: TuerInhalt[] = [
	t('Heute ist Nikolaustag! Er hat geteilt, was er hatte. Was teilst du heute?'),
	t('Heute ist Nikolaustag! Stell jemandem heimlich etwas Kleines in den Schuh.'),
	t('Heute ist Nikolaustag! Er soll drei Mädchen heimlich mit Gold geholfen haben.'),
	t('Heute ist Nikolaustag! In Myra rettete er der Legende nach die Stadt vor dem Hunger.')
];
export const heiligabend: TuerInhalt[] = [
	t('Heute ist Heiliger Abend. Wir wünschen euch ein Fest voller Licht!'),
	t('Heute ist Heiliger Abend. Lest gemeinsam die Weihnachtsgeschichte, Lukas 2.'),
	t('Heute ist Heiliger Abend. Zündet alle vier Kerzen an und denkt an wen, der euch fehlt.'),
	t('Heute ist Heiliger Abend. Singt „Stille Nacht“, so laut oder leise ihr wollt.')
];
