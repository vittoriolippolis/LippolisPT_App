// Le note del coach vengono prima del metodo: ogni frase reale delle schede (Francesca, Marika, Micaela, Vittorio)
// deve dare i ruoli giusti per serie. B base · I sale · N carico nuovo · K resta · U sale (top set/back-off) · T = tutte.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ruoliCarichiDaNota: R } = require(path.join(__dirname, "..", "www", "note-carichi.js"));
const html = fs.readFileSync(path.join(__dirname, "..", "www", "athlete.html"), "utf8");
const qz = fs.readFileSync(path.join(__dirname, "..", "www", "src", "questionari-ui.mjs"), "utf8");

const casi=[
['Lat pulldown',3,"Prima programmazione nella palestra nuova. Questa settimana sale solo la seconda serie, le altre restano sul carico base: le prime sedute servono anche a prendere le misure alle macchine. Gomiti verso i fianchi e massimo allungamento in alto ad ogni ripetizione.",'B I B'],
['Hip thrust machine',4,"La seduta più importante della settimana. Sale il carico solo sulla seconda serie, le altre restano sul base. Spingi con i talloni, bacino in retroversione e 1\" di blocco in alto: voglio i glutei che bruciano, non la zona lombare.",'B I B B'],
['Leg Press orizzontale',3,"Gambe davanti e un richiamo alla parte alta. Anche oggi sale solo la seconda serie. Piedi alti e larghi sulla pedana e ginocchia in linea con le punte: qui lavorano glutei e adduttori, perciò spingi con il tallone.",'B I B'],
['Lat pulldown',3,"Questa settimana seconda e terza serie sul carico nuovo, la prima resta sul base. Se in questi giorni il carico ti sembra più pesante del solito è fisiologico: un calo del 10-15% a parità di sforzo è previsto e non è un passo indietro. Gomiti ai fianchi, allungamento pieno in alto.",'B N N'],
['Hip thrust machine',4,"Hip thrust: seconda e terza serie sul carico nuovo, prima e quarta sul base. Se oggi il carico non sale tieni quello che conosci e lo ritenti alla prossima seduta, lo step non si perde. Talloni, retroversione, 1\" di blocco in alto.",'B N N B'],
['Lat pulldown',3,"Si riparte a volume pieno. Dalla seconda serie in poi lavori sul carico nuovo, la prima resta di avvicinamento sul base. Se nei primi giorni del ciclo il carico non sale, tieni quello che conosci e riprovi alla prossima seduta. Gomiti ai fianchi, allungamento pieno.",'B N N'],
['Hip thrust machine',4,"Volume pieno. Hip thrust: dalla seconda alla quarta serie sul carico nuovo, la prima sul base. Se in questi giorni hai crampi e lo stacco ti toglie stabilità, oggi lo salti e aggiungi le sue tre serie al leg curl: il lavoro sui femorali resta identico.",'B N N N'],
['Leg Press orizzontale',3,"Dalla seconda serie in poi sul carico nuovo. Leg press con piedi alti e larghi e ginocchia in linea con le punte. Un calo del 10-15% a parità di sforzo in questi giorni è previsto: le serie le voglio pulite, non eroiche.",'B N N'],
['Lat pulldown',3,"Settimana di consolidamento: tutte le serie sul carico nuovo, prima compresa. È la settimana più dura del blocco perciò niente tecniche d'intensità, tutta l'energia va nel carico. Gomiti ai fianchi, allungamento pieno in alto.",'N N N T'],
['Hip thrust machine',4,"Consolidamento: quattro serie di hip thrust tutte sul carico nuovo. Se l'ultima non entra pulita la chiudi sul base e me lo segni. Talloni, retroversione, 1\" di blocco in alto.",'N N N N T'],
['Leg Press orizzontale',3,"Piedi alti e larghi sulla pedana. Tutte le serie sul carico nuovo anche qui. Leg press stance larga: discesa controllata, spinta con il tallone, nessun blocco in estensione. Oggi ci concediamo solo carico, niente extra.",'N N N T'],
['Lat pulldown',3,"Si apre un nuovo giro: il carico che hai chiuso su tutte le serie diventa la tua base e sale solo la seconda serie. Se ti sembra più pesante del solito è fisiologico in questi giorni, punta sulla qualità della tirata.",'B I B'],
['Hip thrust machine',4,"Nuovo giro anche sull'hip thrust: base sul carico consolidato e sale solo la seconda serie. Ultima settimana della programmazione perciò segna bene tutti i carichi, ci servono per costruire la prossima.",'B I B B'],
['Leg Press orizzontale',3,"Piedi alti e larghi sulla pedana. Ultima seduta della programmazione. Base sul carico consolidato, sale solo la seconda serie. Chiudi bene e mandami i carichi di tutte e tre le sedute.",'B I B'],
['Trazione scapolare alla sbarra',2,"Si riparte, e si riparte dalla sbarra. Oggi su ogni esercizio con i carichi la prima serie è di misura, nella seconda sali di uno scatto e la porti fino in fondo, la terza torna alla base. Sono i giorni in cui statisticamente stai meglio, perciò si chiede. Qui intanto: appesa a braccia tese, porta giù le scapole e tienile 2\", poi rilascia. I gomiti non si piegano.",'B I'],
['Trazioni presa stretta',4,"Qui si sale di ripetizioni, non di carico: la seconda serie chiude un colpo in più del tuo solito, le altre restano dove sono. Presa prona appena oltre la larghezza delle spalle.",'K K K K'],
['Leg press a 45°',4,"Prima serie con il carico che conosci, nella seconda sali di uno scatto e la porti fino in fondo, terza e quarta tornano alla base. La leg press resta il tuo lavoro di forza: 6-8 colpi veri, perciò un carico che ti faccia dubitare.",'B I B B'],
['Spinte su panca inclinata con manubri',4,"Prima serie di misura, seconda con uno scatto in più portata in fondo, terza e quarta alla base. Panca a 30°, scapole indietro e giù, petto in fuori.",'B I B B'],
['stacchi gambe tese',3,"Prima serie di misura, seconda con uno scatto in più portata in fondo, terza alla base con la fatica addosso. Bacino che va indietro, non in basso.",'B I B'],
['Trazione scapolare alla sbarra',2,"Oggi il carico nuovo lo porti su seconda e terza serie, la prima resta di misura. Eccentriche controllate ovunque.",'B N'],
['Leg press a 45°',4,"Oggi il carico nuovo sale anche sulla terza serie, la prima resta di misura e la quarta torna alla base. Controlla la fase eccentrica, nessun rimbalzo in buca.",'B N N B'],
['Spinte su panca inclinata con manubri',4,"Oggi il carico nuovo sale su seconda e terza serie, la quarta torna alla base. Eccentrica controllata fino al massimo allungamento, poi spingi.",'B N N B'],
['stacchi gambe tese',3,"Oggi il carico nuovo lo porti anche sulla terza serie. Cerca lo stiramento dei femorali in basso prima di risalire.",'B N N'],
['Trazione scapolare alla sbarra',2,"Oggi tutte le serie al carico nuovo, dalla prima all'ultima, e nessuna tecnica d'intensità: il peso è già il più alto del blocco. Se la sbarra ti sembra più pesante del solito è previsto.",'N N T'],
['Leg press a 45°',4,"Tutte e quattro le serie con il carico nuovo, nessuna tecnica: oggi conta portare a casa il peso su ogni serie. Se le gambe ti sembrano più pesanti del solito è previsto, e se devi scendere di un 10% fallo senza drammi.",'N N N N T'],
['Leg extension',3,"Fermo di 1\" in massima contrazione, eccentrica controllata. Oggi nessun drop set: tre serie pulite al carico nuovo.",'N N N T'],
['Trazione scapolare alla sbarra',2,"Si torna a chiedere, e oggi si misura: nelle trazioni la prima serie è un test. Sugli altri esercizi prima serie di misura, seconda con uno scatto in più, terza alla base. Prepara bene le spalle.",'null'],
['Trazioni presa stretta',4,"Prima serie: test. Quante trazioni pulite riesci a chiudere, mento sopra e braccia distese in basso, zero slanci: me le segni. Dopo il test, la seconda serie chiude un colpo in più del tuo solito, terza e quarta restano dove sono.",'K K K K'],
['Spinte su panca inclinata con manubri',4,"Si torna a spingere: prima serie di misura, seconda che sale di uno scatto, terza e quarta alla base. Vediamo quanto riesci a far lievitare i carichi.",'B I B B'],
['Leg press a 45°',4,"Carico nuovo su seconda e terza serie. Discesa controllata, ginocchia in linea, e l'ultima serie la chiudi con la stessa profondità della prima.",'B N N B'],
['Leg press a 45°',3,"Nuovo blocco: si riparte dai carichi con cui hai chiuso il precedente. Sui multiarticolari prima serie al carico che conosci, seconda al carico aumentato portata fino in fondo al range, terza torni al base con la fatica addosso. Se in questi giorni il carico scende del 10-15% è previsto: ROM intero e serie pulite, il resto non si negozia. Sugli isolamenti scegli il carico con cui chiudi tutto il range e le ultime ripetizioni ti costano davvero. Leg press, hip thrust e abductor sono saliti per tutto il blocco: da lì parti. Pendulum e leg curl cambiano, perciò la prima serie serve a prendere le misure.",'B I B'],
['Leg extension',3,"Nuovo blocco: si riparte dai carichi con cui hai chiuso il precedente. Sui multiarticolari prima serie al carico che conosci, seconda al carico aumentato portata fino in fondo al range, terza torni al base con la fatica addosso. Sugli isolamenti scegli il carico con cui chiudi tutto il range e le ultime ripetizioni ti costano davvero.",'null'],
['Lat machine',3,"Settimana in cui si chiede. Sui multiarticolari prima serie al base, seconda e terza al carico aumentato: il carico che hai toccato sulla seconda serie adesso lo porti anche sulla terza. Eccentrica controllata in 3\" su ogni esercizio, zero rimbalzi. Oggi entra una tecnica d'intensità sull'isolamento: come si esegue lo trovi scritto nella sua nota. Sul push down chiudi con il doppio stripping. Presa prona poco più larga delle spalle.",'B N N'],
['Lat machine',3,"Tutte e tre le serie al carico aumentato, prima compresa: il carico nuovo non è più un tentativo, lo porti dall'inizio alla fine. Se oggi il carico pesa di più e scende del 10-15% è previsto. Cambia la tecnica d'intensità sull'isolamento: la trovi scritta nella sua nota. Sul push down chiudi con la serie interrotta.",'N N N T'],
['Lat machine',3,"Si riparte dopo lo scarico: tutte e tre le serie al carico nuovo, prima compresa. Non ti chiedo un peso mai toccato, ti chiedo di ripetere su ogni serie quello che hai già portato. Niente tecniche d'intensità: il lavoro lo fa il carico.",'N N N T'],
['Lat machine',3,"Il carico che hai consolidato diventa il tuo nuovo base. Sui multiarticolari prima serie al nuovo base, seconda al carico aumentato portata fino in fondo, terza torni al base con la fatica addosso. È la settimana in cui si chiede di più e la tecnica d'intensità torna sull'isolamento: la trovi nella sua nota. Sul push down torna il doppio stripping.",'B I B'],
['Rematore petto in appoggio',4,"Petto in appoggio, presa larga e gomiti larghi: lavoriamo l'upper back, perciò tiri con i gomiti, non con le mani. Chiudi le scapole a fine corsa con 1\" di fermo e controlla la fase eccentrica fino all'allungamento. Prima serie con il carico della volta scorsa. Nella seconda aumenta il peso: se chiudi le ripetizioni, segnalo come nuovo carico. Terza e quarta con il carico della prima serie: è lì, con la fatica addosso, che capisci se il carico nuovo è davvero tuo.",'B I B B'],
['Curl alternato',3,"Serie pesanti e pure, vecchia scuola: da seduto su panca con la schiena libera, nessun dondolio e nessun colpo di spalla. Macina chili, non reps.",'null'],
['Spinte manubri 30',3,"MADRE. SALE IL TOP SET. Se in taratura l'hai chiuso a 8 pulite, aggiungi lo scatto minimo e portalo fino in fondo. Il back-off resta dov'era. Scapole addotte.",'U K K'],
['Spinte manubri 30',3,"MADRE. SALE IL BACK-OFF. Il top set resta al carico nuovo, adesso è il back-off a prendere lo scatto. Sulle rifiniture compare lo stripping nell'ultima serie.",'K U U'],
['Spinte manubri 30',3,"MADRE. CONSOLIDAMENTO. Top set e back-off al carico nuovo, nessun aumento. Esecuzione immacolata.",'K K K'],
['Spinte manubri 30',3,"MADRE. NUOVO GIRO. Il top set riparte dallo scatto successivo, il back-off resta fermo. Se lo scatto non regge le 6, torna indietro e lavora sulle ripetizioni.",'U K K'],
['Spinte manubri 30',3,"MADRE. CHIUSURA DEL BLOCCO. Sulla madre il top set va fino al cedimento concentrico, senza tecniche addosso. Back-off al carico nuovo se il top set è salito.",'K K K'],
['Spinte manubri 30',3,"MADRE. TARATURA. Top set: trova il carico con cui chiudi 6-8 pulite e fermati lì. Back-off: togli il 15-20% e macina 10-12.",'K K K'],
['Curl ai cavi',3,"Superserie con il push down: prima un braccio, poi l'altro, poi subito al cavo senza recupero. Scala il carico di un 10% rispetto a quello che useresti da fresca: in superserie ti serve.",'null'],
['Leg extension',3,"ULTIMA SERIE - drop set: spara quanti più colpi possibili, recupera 20\" e con lo stesso carico chiudi altre reps.",'null'],
['Alzate laterali manubri',3,"Busto leggermente inclinato in avanti, mignolo che sale per primo. Obiettivo MC16: 14 kg × 15. · Ultima serie: stripping doppio, togli il 20% due volte",'null'],
['Leg extension',3,"Esercizio nuovo, perciò carico gestibile e ripetizioni pulite. Se il bacino si sposta per aiutarti, scala il carico.",'null'],
// Frasi delle schede dell'autunno 2026 (dicembre: i carichi suggeriti non seguivano la nota).
["Spinte su panca inclinata con manubri",4,"Prima serie col carico che conosci, serve a prendere le misure. Nella seconda sali di uno scatto e portala fino in fondo. Terza al carico nuovo se la seconda è stata pulita, altrimenti torni alla base.","B I N B"],
["Hack Squat",4,"Prima serie alla base, seconda sali di uno scatto e portala fino in fondo, terza nuovo carico se la seconda è stata pulita, quarta alla base. Profondità prima del carico, sempre.","B I N B"],
["Spinte su panca inclinata con manubri",4,"Oggi il carico nuovo prende tre serie su quattro: solo la prima resta alla base. È qui che si vede se quel carico è davvero tuo.","B N N N"],
["Rematore al Macchinario T-Bar",4,"Solo la prima serie resta alla base: seconda, terza e quarta al carico nuovo.","B N N N"],
["Croci Pectoral Machine",4,"Serie dritte al carico nuovo.","N N N N T"],
["Spinte su panca inclinata con manubri",4,"Seconda e terza serie uno scatto sopra il tuo carico base, prima e quarta al base. Se nella terza non arrivi a 8 colpi puliti torna al base: non voglio ripetizioni sporche pur di tenere il peso.","B N N B"],
["Rematore al Macchinario T-Bar",4,"Le due serie centrali vanno uno scatto sopra il tuo base, prima e quarta restano al base. Voglio la stessa chiusura delle scapole sia sul carico leggero sia su quello pesante.","B N N B"],
["Rematore al Macchinario T-Bar",4,"Una serie al base per prendere confidenza, poi tre serie uno scatto sopra.","B N N N"],
["Leg press a 45°",4,"Prima serie al base, dalla seconda alla quarta uno scatto sopra.","B N N N"],
["Spinte su panca inclinata con manubri",4,"Tutte e quattro le serie allo stesso carico, uno scatto sopra il tuo base. Quattro serie identiche: quando ci riesci, quel carico è tuo.","N N N N"],
["Rematore al Macchinario T-Bar",4,"Quattro serie, un solo carico: quello uno scatto sopra il base, dalla prima all'ultima.","N N N N"],
["Pendulum Squat",3,"Prima serie con il carico della volta scorsa, seconda e terza con un peso più alto. Se nella terza non arrivi a 8 reps pulite, torna al carico della prima.","B N N"],
["Chest Press Convergente",3,"Nella prima serie il carico della volta scorsa, seconda e terza più pesanti. Se nella terza scendi sotto le 8 reps, torna al carico della prima.","B N N"],
["Pendulum Squat",3,"Prima serie con il carico della volta scorsa, seconda e terza con il peso più alto che hai chiuso finora: oggi cerchiamo una rep in più, non un disco in più.","B M M"],
["Stacco rumeno con bilanciere",2,"Prima serie con il carico più alto della volta scorsa. Nella seconda aumenta ancora, ma solo se la schiena è rimasta ferma dall'inizio alla fine.","M I"],
["Pendulum Squat",3,"Tutte e tre le serie con il carico più alto che hai chiuso finora. La terza deve scendere quanto la prima, anche con le gambe che bruciano.","M M M T"],
["Rematore al Macchinario T-Bar",3,"Tre serie identiche, stesso carico e stessa chiusura delle scapole.","M M M"],
["Pendulum Squat",3,"Tre serie con lo stesso carico della volta scorsa, a caccia delle 10 reps su tutte.","K K K"],
["Pendulum Squat",3,"Prima con il carico della volta scorsa, nella seconda dammi il peso più alto che hai mai messo sul pendulum, nella terza torna al carico della prima.","B X B"],
["Crunch ai cavi in ginocchio",2,"Corda ai lati della testa. Prima serie con il carico della volta scorsa, nella seconda aumenta se hai chiuso 12 reps.","B I"],
["Lat Machine",3,"Petto alto e gomiti che scendono verso i fianchi. Chiuse 12 reps in tutte e tre le serie, la volta dopo aumenta.","K K K"],
["Spinte in alto con manubri da seduto",3,"Se nel top set hai già chiuso 7 reps sali di uno scatto, altrimenti stesso carico e una rep in più. Nel bake off la seconda serie più pesante della prima. Dopo il top set scala il carico.","U B I"],
["Spinte in alto con manubri da seduto",3,"Oggi si macina: top set con il carico più alto che muovi per almeno 5 reps pulite, poi bake off con lo stesso peso in entrambe le serie.","M M M"],
["Spinte in alto con manubri da seduto",3,"Top set e bake off: riparti dal carico che conosci e se nel primo set chiudi 7 reps, la volta dopo si sale. Dopo il top set scala il carico.","K K K"],
["Spinte su panca inclinata con manubri",3,"Ultima seduta di petto del blocco: top set con uno scatto in più, anche solo per 5 reps pulite. Nel bake off il carico che reggi in entrambe le serie.","U M M"],
["Spinte in alto con manubri da seduto",3,"Consolidamento: stessi carichi della volta scorsa dalla prima all'ultima serie, nessuna tecnica. Se il top set oggi ti sembra meno pesante, stiamo lavorando bene.","K K K"],
["Leg Curl sdraiato",3,"Ultima serie a serie interrotte: 5 colpi, 20\" di pausa, altri 5, 20\" di pausa, e chiudi gli ultimi a fatica con lo stesso carico.","null"],
["Calf Raises alla Pressa a 45°",4,"Scendi con il tallone finché il polpaccio tira, resta 2\" lì e sali più in alto che puoi. Non voglio vedere serie con reps infinite: carichi pesanti.","null"],
];

for (const [nome, n, nota, atteso] of casi) {
  test(`${nome} (${n} serie): ${nota.slice(0, 70)}…`, () => {
    const r = R(nota, { nome, n });
    assert.equal(r ? r.ruoli.join(" ") + (r.tutte ? " T" : "") : "null", atteso);
  });
}

test("«segnalo come nuovo carico» fa salire la base, le altre frasi no", () => {
  assert.equal(R("Prima serie con il carico della volta scorsa. Nella seconda aumenta il peso: se chiudi le ripetizioni, segnalo come nuovo carico.", { n: 3 }).promuovi, true);
  assert.equal(R("Anche oggi sale solo la seconda serie.", { n: 3 }).promuovi, false);
});

test("il motore usa la nota prima del metodo classico", () => {
  assert.match(html, /<script src="note-carichi\.js[^"]*"><\/script>/);
  assert.match(html, /PRIMA LE NOTE[^\n]*\n\s*if\(mode==='range'\|\|mode==='variabili'\)\{\n\s*const daNota=suggDaNota\(/);
  const i = html.indexOf("const daNota=suggDaNota("), j = html.indexOf("if(conv) return conv;"), k = html.indexOf("tecnica1(seq,st).forEach");
  assert.ok(i > 0 && i < j && j < k, "nota → conversione → metodo classico");
});

test("esercizi alternati: carico e ripetizioni insieme, non per braccio", () => {
  assert.match(html, /const RX_ALTERNATO=\/\\balternat\\w\*\/i;/);
  assert.match(html, /RX_ALTERNATO\.test\(ex\.nome\|\|''\)\) return false;/);
  assert.match(html, /if\(!uni&&perSide\)\{/);
});

test("ricalcolo del carico arrotondato sugli scatti del carico usato (niente ↓ 12 kg da 12,5 kg)", () => {
  assert.match(html, /let kg=ideale>=rifKg \? rifKg\+Math\.floor\(\(ideale-rifKg\)\/st\+0\.5\)\*st : rifKg-Math\.ceil/);
  assert.match(html, /const tetto=Math\.max\(maxKg\*1\.10,maxKg\+st\);/);
});

test("questionario leggibile: colori del tema dell'app, mai lo sfondo esterno --bg", () => {
  assert.doesNotMatch(qz, /var\(--bg/);
  assert.match(qz, /\.qz\{[^}]*background:var\(--device/);
  assert.match(qz, /\.qz-d\{[^}]*background:var\(--surface/);
  assert.match(qz, /\.qz-av\{border:0; background:var\(--accent,#12c7a2\); color:var\(--on-accent/);
  assert.match(qz, /\.qz-scala \.qz-opz\{display:grid; grid-template-columns:repeat\(5,1fr\)/);
});

test("indicazioni sul carico scritte in altro modo: percentuale, chili, carico da trovare, soglia per salire", () => {
  assert.deepEqual([R("Settimana di scarico: circa il 70% dei carichi abituali, nessun cedimento.", { n: 3 })].map((r) => [r.tipo, r.perc])[0], ["perc", 0.7]);
  assert.deepEqual([R("Carico di lavoro: 22 kg per manubrio, non oltre.", { n: 2 })].map((r) => [r.tipo, r.kg])[0], ["kg", 22]);
  assert.deepEqual([R("Trova un 12-15 RM pulito e segnalo.", { n: 3 })].map((r) => [r.tipo, r.reps])[0], ["trova", 15]);
  assert.deepEqual([R("Chiuse 12 reps in tutte e tre le serie, la volta dopo il carico sale.", { n: 3 })].map((r) => [r.tipo, r.soglia])[0], ["tot", 12]);
  assert.equal(R("Panca 75, niente top set: due serie da 15-20 reps con tre colpi sempre in canna.", { n: 2 }), null);
});
