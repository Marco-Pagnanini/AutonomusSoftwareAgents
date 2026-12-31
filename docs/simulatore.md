# Simulatore ASA · appunti di progettazione

## Decisioni concordate

- Deliveroo.js rimane intatto. Il simulatore usa il motore originale tramite le sue interfacce esistenti.
- Sul Mac si eseguono più partite in parallelo. L’interfaccia si apre nel browser e ricorda T3 Code, con la partita selezionata al centro.
- Una serie può includere più mappe selezionate insieme.
- Ogni serie confronta due agenti. Possono essere BDI, LLM o implementare altre strategie. La riscrittura degli agenti viene dopo.
- ASA ospita gli agenti sviluppati nel progetto e permette di registrare agenti esterni. Entrambi supportano il versionamento. Una serie può confrontare anche due versioni dello stesso agente.
- Due modalità, insieme nella stessa partita oppure separati sulla stessa configurazione. Durata predefinita di 3 minuti, modificabile per serie.
- La sezione Mappe accetta JSON incollato. Lo storico deve permettere di consultare i risultati e scorrere nel tempo il replay della mappa.
- Priorità alla vista 3D di Deliveroo.js integrata nell’interfaccia ASA. Prevedere anche una vista 2D essenziale, secondaria.
- Pausa e ripresa per serie e singole partite. La ripresa esatta di una partita in corso è un requisito da verificare sul motore originale.
- Esportazione CSV, JSON e grafici, con report PDF per presentare il confronto tra agenti.

### Stack approvato

Tutto il codice sviluppato in ASA sarà in TypeScript, inclusi il gestore delle partite, l’analisi statistica e gli agenti interni. Deliveroo.js mantiene il proprio codice originale. Gli agenti esterni si avviano come processi separati e possono usare il proprio linguaggio.

| Ambito | Tecnologia |
|---|---|
| Monorepo | pnpm Workspaces |
| Interfaccia web | React e Vite |
| Stili e componenti | Tailwind CSS e shadcn/ui |
| Servizio locale e API | Node.js e Fastify |
| Aggiornamenti in tempo reale | Socket.IO |
| Persistenza locale | SQLite e Drizzle |
| Test automatici | Vitest |

## Mappa dei sorgenti

Analisi statica delle revisioni indicate. Le versioni degli agenti personali e le prestazioni sul Mac restano da verificare. I percorsi sono relativi alla radice del rispettivo repository.

### [Deliveroo.js · ee73b21](https://github.com/unitn-ASA/Deliveroo.js/tree/ee73b210d66fd324d603718947d8aad17a876938)

| Dove | Responsabilità e conseguenze per ASA |
|---|---|
| [backend/index.js](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/backend/index.js), backend/src/app.js, httpServer.js, ioServer.js | Processo Node, REST e Socket.IO. Il backend 3.0.7 può girare senza una scheda dedicata per ogni partita. |
| [backend/tests/e2e/helpers.mjs](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/backend/tests/e2e/helpers.mjs#L45-L85) | Esempio ufficiale di processo figlio con porta dedicata, argomento --game, attesa di /api/plugins e arresto. |
| [backend/src/config/config.js](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/backend/src/config/config.js#L110-L145), argParser.js, routes/configs.js | --game accetta un percorso o il nome di un asset. Un file locale passa da JSON.parse. Verificare anche la configurazione effettiva con GET /api/configs perché il server può rispondere dopo un errore di caricamento. Alcuni esempi in CONFIGURATION.md e API.md si riferiscono a versioni diverse. |
| [Pacchetto assets](https://github.com/unitn-ASA/Deliveroo.js/tree/ee73b210d66fd324d603718947d8aad17a876938/packages/%40unitn-asa/deliveroo-js-assets) | assets/games contiene gli scenari. src/games.js espone parseJson con validazione. Conservare sia il JSON originale sia le regole effettive, inclusi pacchi, giocatore, NPC, plugin e missioni. Nell’SDK mapRows.js interpreta celle larghe due caratteri, anche 5!, e l’ultima riga corrisponde a y=0. |
| backend/src/core/Grid.js, Clock.js, myGrid.js, myClock.js, systems/, npc/, plugins/ | Griglia, tempo, entità, ricompense e regole vivono nel motore. Il riavvio della griglia lascia in vita il clock. L’intervallo CLOCK cambia la granularità temporale. Partenze, pacchi e ricompense usano Math.random senza un seed comune esposto. |
| [AdminConnectionComponent.js](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/backend/src/ioServer/connectionComponents/AdminConnectionComponent.js), [emitGodSensing.js](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/backend/src/ioServer/emitters/emitGodSensing.js) | L’osservatore amministratore non occupa caselle. Riceve lo stato globale iniziale e aggiornamenti su cambiamento, al massimo uno per frame. Include frame, agenti, punteggi, pacchi, casse ed entità dei plugin. positions può essere null. Memorizzare anche mappa e modifiche alle celle. |
| backend/src/routes/agents.js, parcels.js, middlewares/token.js | GET /api/agents restituisce ID e punti. Associare gli ID ai concorrenti, escludere gli NPC e acquisire i risultati prima della disconnessione. |
| [frontend/src/components/panels/Chrono.vue](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/frontend/src/components/panels/Chrono.vue#L12-L50), frontend/src/states/myTournament.js | Il frontend Vue azzera i punteggi, cancella i pacchi e avvia il conto alla rovescia. A fine round salva la classifica e smette di aggiornarla. Il mondo continua. La classifica del corso raggruppa per nome squadra. |

### [DeliverooAgent.js · 220532c](https://github.com/unitn-ASA/DeliverooAgent.js/tree/220532c12d7f7e8a62c6d7d28a71d34a3d779b1f)

| Dove | Responsabilità e conseguenze per ASA |
|---|---|
| index.js, demo_agent_client.js, demo_agent_socket.js, package-lock.json | Raccolta didattica. Il client effettivo è il [pacchetto SDK di Deliveroo.js](https://github.com/unitn-ASA/Deliveroo.js/tree/ee73b210d66fd324d603718947d8aad17a876938/packages/%40unitn-asa/deliveroo-js-sdk), versione 3.0.3 nel lockfile degli esempi. DjsConnect usa HOST, TOKEN e NAME. Un token già impostato prevale sul nome. |
| lab1–lab4 | Connessione, revisione delle credenze, reazioni e intenzioni. lab4-ControlLoopIntentionRevision/intention_revision.js è un riferimento per il ciclo BDI. |
| lab5–lab8, labExtra, missionAgents/ | Pianificazione, coordinamento, apprendimento per rinforzo, uso di strumenti LLM ed esempi di missioni. Diversi esempi LLM attendono istruzioni. Prima di inserirli in una serie verificare che sappiano giocare autonomamente. |
| [benchmarkAgent/](https://github.com/unitn-ASA/DeliverooAgent.js/tree/220532c12d7f7e8a62c6d7d28a71d34a3d779b1f/benchmarkAgent), leaderboard.js | multiple_run.js avvia cinque agenti sullo stesso endpoint. Non gestisce serie indipendenti. Prima di adottare benchmarkAgent.js come avversario di riferimento, verificare coordinate zero, firma degli eventi delle celle e condizioni di arrivo. |
| [site/deliveroo-runtime.mjs](https://github.com/unitn-ASA/DeliverooAgent.js/blob/220532c12d7f7e8a62c6d7d28a71d34a3d779b1f/site/deliveroo-runtime.mjs), site/src/sandbox.js | Precedente utile per fissare una revisione del server e versioni compatibili di SDK e asset. La sandbox dei laboratori esegue il backend nel browser. |

### Dettagli da ricordare per l’integrazione

- In src/client/DjsClientSocket.js dell’SDK, la connessione del trasporto precede la disponibilità di self. Registrare i listener prima di connettersi. Imporre una scadenza per configurazione, mappa e primo sensing. Un’azione senza conferma entro il secondo previsto dall’SDK potrebbe comunque essere stata applicata.
- Per leggere le risposte HTTP usare fetch con controllo dello stato e del corpo JSON. In DjsRestClient.js 3.0.3 alcuni metodi serializzano direttamente Response. Le metriche amministrative possono aiutare a rilevare sovraccarico del Mac.
- Lo spawner può generare subito un pacco. Con generation_event impostato a infinite, cancellarlo alla partenza può lasciare la mappa senza pacchi per tutta la gara. Segnalare questa combinazione in fase di configurazione.
- L’esempio LLM che riceve il prompt dall’ambiente stampa la chiave API. Escludere qualsiasi output sensibile dall’archivio.

## Proposta da discutere

### Navigazione

Nella barra laterale, Nuova serie, Mappe, Agenti e serie recenti espandibili. Al centro, la partita selezionata con tempo, punteggio e avanzamento della serie. Selezionando una partita conclusa, lo stesso spazio mostra il replay con cursore temporale. Selezionando la serie, si vedono risultati complessivi e per mappa. Cambiare vista non modifica l’esecuzione.

### Diretta e replay

Mostrare in 3D solo la partita selezionata. Le altre proseguono senza rendering. Mantenere tempo, punteggi e selezione della partita quando si cambia vista. Per il 2D basta una pianta della griglia con agenti, pacchi, ostacoli e consegne.

Il frontend originale separa scena e pannelli in [MainView.vue](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/frontend/src/views/MainView.vue). La scena Vue e Three.js in [Deliveroojs.vue](https://github.com/unitn-ASA/Deliveroo.js/blob/ee73b210d66fd324d603718947d8aad17a876938/frontend/src/components/threejs/Deliveroojs.vue) legge la connessione globale e inizializza i controlli. Prima prova tecnica proposta: verificare se si può integrare la vista originale in sola lettura dentro ASA, senza esporre comandi amministrativi. Verificare separatamente la possibilità di alimentarla con stati registrati e saltare a un istante del replay.

### Pausa e ripresa

- **Serie**. Sospendere i nuovi avvii e lasciar terminare le partite attive. Salvare la coda e i risultati in SQLite. Dopo un riavvio del Mac, conservare le partite concluse e riprogrammare quelle interrotte, tenendo traccia dei tentativi incompleti senza contarli due volte.
- **Partita in corso**. Il backend esaminato non espone una pausa globale. Provare la sospensione coordinata dei processi locali del motore e degli agenti, escludendo la pausa dal cronometro. Verificare timer, connessioni, pacchi, azioni pendenti e chiamate LLM esterne. Se una pausa altera il gioco, segnalare la partita e tenerla separata dai risultati validi. Una ripresa dallo stesso stato dopo un riavvio del Mac richiederebbe il ripristino dello stato interno del motore e degli agenti.
- **Visione**. Consentire di fermare la riproduzione, scorrere la registrazione e tornare alla diretta mentre la partita continua. Distinguere questo comando dalla pausa della partita.

### Esportazione e report

Generare i file dagli stessi risultati salvati che alimentano la schermata Statistiche. Includere ID della serie, versioni, modalità e filtri applicati. Usare CSV per i risultati per partita, JSON per dati e configurazioni pubbliche, SVG e PNG per i singoli grafici.

Il PDF proposto si apre con una pagina di sintesi e prosegue con il dettaglio per mappa.

1. Domanda del confronto, agenti e versioni, numero di confronti validi e interrotti, risultato principale e incertezza.
2. Grafico a barre impilate con vittorie, pareggi e sconfitte per mappa. Indicare il numero di confronti e la percentuale di vittorie con intervallo di confidenza al 95%.
3. Distribuzione dei punteggi e differenze tra agenti per mappa. Presentare separatamente scontri diretti e prove individuali. Per gli LLM aggiungere costo e latenza solo se misurati.
4. Metodo e limiti. Specificare versione di Deliveroo.js, durata, regole, parallelismo, trattamento delle partite interrotte e casualità degli scenari. Dichiarare come vengono pesate le mappe nel riepilogo.

### Agenti e versioni

Nella sezione Agenti, ogni agente ha un nome, una provenienza (interno ad ASA o cartella esterna) e uno storico delle versioni. Nella Home si sceglie una versione per ciascun concorrente. Dallo storico si possono selezionare due versioni e aprire una nuova serie con entrambe già impostate.

Proposta da discutere per il salvataggio delle versioni:

- Al lancio della serie fissare entrambe le versioni per tutte le partite, comprese quelle ancora in coda. Se cambiano i file durante la serie, le partite successive continuano a usare la copia iniziale.
- Riutilizzare una versione esistente se gli input coincidono. In caso di modifiche salvare una nuova versione locale con identificativo automatico, nome e note facoltativi. Evitare di richiedere un commit Git per ogni esperimento.
- Conservare il codice necessario all’avvio, il comando, la versione del runtime, il file di blocco delle dipendenze se disponibile e la configurazione pubblica. Registrare il commit Git quando presente e un’impronta dei contenuti effettivi, incluse le modifiche locali. Per gli LLM includere modello, prompt e parametri di generazione. Escludere credenziali e file personali dalle copie.
- Collegare risultati e replay agli identificativi immutabili delle versioni. Segnalare le dipendenze esterne che potrebbero impedire una futura riesecuzione, come un modello remoto non più disponibile.

### Idea da esplorare · Mappa delle decisioni dell’agente BDI

Domanda guida: «Su questa mappa, se un altro agente blocca il percorso verso un pacco, che cosa fa il mio agente e perché?»

- Selezionare una mappa, una versione dell’agente e, tramite un selettore in alto, un ostacolo o un evento da esplorare. Evidenziare sul grafo il percorso decisionale passo per passo, lasciando visibili le alternative e le condizioni che le attivano.
- Mostrare ciò che l’agente percepisce, come aggiorna le proprie credenze, quali obiettivi considera, quale intenzione mantiene o rivede e quale azione sceglie. Rendere visibile anche il ritorno a una decisione precedente se l’azione fallisce.
- Nell’esempio del passaggio bloccato, esplorare cosa cambia se l’ostacolo si sposta oppure rimane fermo. Attendere, ricalcolare il percorso o cambiare obiettivo sono esempi da verificare nel codice della versione selezionata.
- Possibile flusso di creazione: fornire all’AI il codice e le revisioni dell’agente, ottenere un JSON strutturato da importare in ASA e collegare i passaggi del grafo alle funzioni che li determinano. Conservare il legame tra grafo e versione dell’agente.
- Distinguere ciò che il codice prevede in uno scenario ipotetico da ciò che è accaduto in partita. Per evidenziare le decisioni effettive durante un replay servirebbe una traccia prodotta dall’agente e sincronizzata con la partita. I soli movimenti osservati sulla mappa non rivelano il motivo della scelta.

Appunto preliminare. Restano aperti il design, il formato JSON e l’eventuale integrazione con i replay.

### Confini del codice

1. **Interfaccia web** per configurazione, diretta, replay e statistiche. Usa lo stesso visualizzatore per stati dal vivo e registrati.
2. **Servizio locale** responsabile di coda, limiti di concorrenza, processi e durata. Rimane attivo anche a scheda chiusa. Un processo Deliveroo.js nuovo e una porta per partita. Partire con poche partite simultanee e misurare ritardi prima di aumentare il limite.
3. **Integrazione con Deliveroo.js** per validazione, avvio, osservazione e risultati. I privilegi di amministrazione restano nel servizio. Gli agenti vedono solo ciò che consente il gioco.
4. **Avvio degli agenti** tramite comando locale e directory di lavoro, con identità e indirizzo assegnati per partita. Registrare versione, parametri pubblici e modello. Evitare segreti nei risultati. Prevedere un segnale di disponibilità e un via comune per agenti compatibili.
5. **Archivio locale** con SQLite per serie, configurazioni, confronti, partite e punteggi. Per i replay, file compressi a blocchi con indice temporale. Conservare lo stato osservato con frame e tempo trascorso. Per scorrere a un istante senza aggiornamenti mostrare l’ultimo stato disponibile.

### Protocollo sperimentale proposto

- Nella Home chiedere il numero di **confronti per mappa**. Con 5 mappe e 20 confronti per mappa si ottengono 100 confronti, quindi 100 partite dirette oppure 200 separate.
- Alternare le mappe in coda, avviando una ripetizione per ciascuna prima di passare alla successiva. Il limite di partite simultanee vale per l’intera serie, indipendentemente dal numero di mappe. Mostrare l’avanzamento complessivo e per mappa.
- Un confronto diretto richiede una partita. Un confronto separato richiede due partite, A da solo e B da solo. Mostrare entrambi i conteggi prima di avviare. In modalità separata aprire il replay di A o B.
- Verificare scenario e connessioni, attendere il primo sensing dei partecipanti, azzerare punti e ripulire i pacchi come nel corso quando lo scenario ne prevede la rigenerazione, quindi dare il via. Il server è già attivo durante la preparazione. Verificare come sincronizzare i programmi esistenti che iniziano subito a muoversi.
- Per la prima prova, fissare come risultato l’ultimo stato globale ricevuto entro la scadenza, conservando il suo frame nel replay. Confrontarlo con la lettura REST finale per diagnosticare scarti. La lettura REST da sola può includere azioni successive. Questa convenzione va testata con una consegna al limite del tempo.
- Per ogni modalità e mappa riportare vittorie, pareggi, sconfitte, confronti validi, differenza media di punti e intervallo di confidenza della percentuale di vittoria. Vittorie di A divise per tutti i confronti validi, inclusi i pareggi. Separare errori tecnici e crash degli agenti, rendendone visibile la frequenza.
- In partite separate lo stesso JSON non garantisce gli stessi pacchi. Confrontare anche le distribuzioni dei punteggi su molte ripetizioni. Non sommare questi risultati agli scontri diretti. Salvare le posizioni iniziali, valutare partenze alternate e registrare la concorrenza effettiva per controllare possibili distorsioni.
- Prima della scala, verificare due partite isolate, uno scenario non valido, un agente che si disconnette e la corrispondenza tra punteggio finale e replay. Stimare spazio su disco e costo delle chiamate LLM su una serie breve.
