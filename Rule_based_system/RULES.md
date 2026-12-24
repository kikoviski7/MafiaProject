# Pravila forme (Role Builder)

Spisak svih pravila po kojima jedno polje forme utiče na drugo.
Svako novo pravilo upisati ovde **u istom formatu**.

## Format

Pravila su zapisana kao *production rules* (IF–THEN / KADA–ONDA):

```
ID       PREFIKS-NN  (ID se ne menja i ne koristi ponovo, ni kad se pravilo obriše)
KADA     uslov nad poljima (I / ILI / NIJE)
ONDA     posledica (PRIKAŽI, SAKRIJ, POSTAVI, OGRANIČI, DODAJ OPCIJE, ODBIJ...)
INAČE    šta važi kad uslov nije ispunjen (ako nije očigledno)
GDE      fajl i funkcija u kojoj je pravilo implementirano
```

Prefiksi:

| Prefiks | Vrsta pravila |
|---|---|
| `VIS` | prikazivanje / skrivanje polja |
| `OPT` | menjanje ponuđenih opcija |
| `VAL` | zaključavanje ili automatsko menjanje vrednosti |
| `EXP` | izvoz u JSON |
| `IMP` | provere pri uvozu JSON-a |
| `TRN` | translator: napredni JSON ↔ jednostavna stranica |
| `CMP` | komponente: pravljenje, biblioteka i prikaz u jednostavnoj stranici |
| `NAV` | prelazak između napredne i jednostavne stranice |

Opšte pravilo za sve `VIS` pravila: **kad se polje sakrije, njegova vrednost se briše**
(ili vraća na podrazumevanu), i skriveno polje se ne izvozi (`EXP-01`).

Nazivi polja su u formatu `Labela` (`data-key`).

---

## VIS — prikazivanje / skrivanje

### VIS-01
- **KADA** `Tip akcije` (`type`) = „Dobijanje informacije"
- **ONDA** PRIKAŽI sekciju „Informacije koje akcija daje"
- **INAČE** SAKRIJ je; `corrupted` = ne
- **GDE** `js/actions.js` → `syncInformation`

### VIS-02
- **KADA** `Tip akcije` (`type`) je izabran I NIJE „Dobijanje informacije"
- **ONDA** PRIKAŽI `Koliko traje efekat akcije?` (`effectDuration`: prazno / „Do kraja faze" / „Zauvek" / „Više faza")
- **INAČE** `effectDuration` = prazno
- **GDE** `js/actions.js` → `syncSpecificFields`

### VIS-03
- **KADA** `Tip akcije` (`type`) = „Menjanje tima"
- **ONDA** PRIKAŽI `U koji tim se menja uloga?` (`changeTeam`)
- **GDE** `js/actions.js` → `syncSpecificFields`

### VIS-04
- **KADA** `Da li je akcija trigger?` (`trigger`) je štiklirano
- **ONDA** PRIKAŽI `Trigger event` (`triggerEvent`);
  SAKRIJ `Faza korišćenja` (`phase`), `Pravilo faze / parnost` (`phaseRule`), `Vrednost N` (`phaseN`)
- **INAČE** obrnuto; `phaseN` se tada prikazuje po pravilu VIS-06
- **GDE** `js/triggers.js` → `syncTrigger`

### VIS-05
- **KADA** `trigger` je štiklirano I `Trigger event` (`triggerEvent`) = „Target je određeni team ili Character Type"
- **ONDA** PRIKAŽI `Team targeta` (`triggerTargetTeam`) i `Character Type targeta` (`triggerTargetCharacterType`: Townsfolk / Outsider / Minion / Demon)
- **GDE** `js/triggers.js` → `syncEvent`

### VIS-06
- **KADA** `trigger` NIJE štiklirano I `Pravilo faze` (`phaseRule`) ∈ {„Svaka N-ta faza", „Sve osim prvih N faza"}
- **ONDA** PRIKAŽI `Vrednost N / broj faza` (`phaseN`)
- **GDE** `js/actions.js` → `syncPhaseRule`

### VIS-07
- **KADA** `Broj korišćenja u toku igre` (`uses`) = „Više puta"
- **ONDA** PRIKAŽI `Koliko puta uloga može da koristi akciju?` (`usesCount`)
- **GDE** `js/actions.js` → `syncUses`

### VIS-08
- **KADA** `Da li uloga bira metu?` (`targetType`) = „Da" (`chooses`)
- **ONDA** PRIKAŽI blok ograničenja izbora i „Broj meta i način izbora"
- **INAČE** SAKRIJ ga; obriši `targetCount`, `chooser`, `targetRestriction`, `repeatLimit`, `repeatCooldown`, `distance`;
  poništi sve izuzetke (`targetExceptions`)
- **GDE** `js/targets.js` → `syncType`
- **NAPOMENA** grupa „Ograničenje ponavljanja mete" je u HTML-u van ovog bloka, pa ostaje vidljiva i kad je „Ne" (vrednosti se ipak brišu)

### VIS-09
- **KADA** `Koga može da odabere?` (`targetWho`) ∈ {„Samo određeni team", „Samo određeni Character Type"}
- **ONDA** PRIKAŽI `Team / Character Type ograničenje` (`targetRestriction`); opcije po OPT-06
- **GDE** `js/targets.js` → `syncWho`

### VIS-10
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** PRIKAŽI `Pravac biranja suseda` (`direction`), `Udaljenost` (`distance`) i
  `Koga na toj udaljenosti?` (`neighborRange`: „Bilo koga do te udaljenosti" / „Samo igrača tačno na toj udaljenosti")
  i štiklu `Udaljenost se računa samo preko živih igrača` (`neighborAliveOnly`)
- **INAČE** `direction` = „Levo", `distance` = prazno, `neighborRange` = „Bilo koga do te udaljenosti",
  `neighborAliveOnly` = ne
- **ZNAČENJE** 3 mesta levo + „Bilo koga" = bilo ko od ta 3 igrača; + „Samo igrača tačno" = samo treći levo.
  `neighborAliveOnly`: mrtvi se preskaču, pa se gledaju najbliži živi susedi (Empath). Bez nje se broje sva mesta,
  pa ako su oba suseda na udaljenosti 1 mrtva, a izuzetak „Mrtve" je štikliran, uloga nema koga da izabere
- **GDE** `js/targets.js` → `syncWho`

### VIS-11
- **KADA** `targetWho` = „Sebe"
- **ONDA** SAKRIJ `Koliko meta uloga mora da odabere?` (`targetCount`) i `Ko bira metu?` (`chooser`)
- **GDE** `js/targets.js` → `syncWho` (`targetCount`), `syncChooser` (`chooser`)

### VIS-12
- **KADA** `Šta akcija vraća?` (`returnType`) = „Broj", ILI `returnType` = „Da/Ne" I `boolRule` ≠ `sameTeam`
- **ONDA** PRIKAŽI `Uslov: team ili Character Type?` (`infoScopeKind`: prazno / „team" / „characterType"; OPT-12)
- **INAČE** `infoScopeKind` = prazno (pa su sakrivena i polja iz VIS-24)
- **NAPOMENA** ranije se prikazivalo uz `infoType` „Broj parova team/Character Type", koji je uklonjen (M-18, M-19)
- **GDE** `js/actions.js` → `syncInfoScope`

### VIS-13
- **KADA** `type` = „Dobijanje informacije" I `Korumpiranje informacije` (`corrupted`) je štiklirano
- **ONDA** PRIKAŽI `Kako se određuje lažna informacija?` (`corruptionMethod`)
- **INAČE** `corruptionMethod` = „Narator određuje"
- **NAPOMENA** `falseInfo` se prikazuje samo uz VIS-25
- **GDE** `js/actions.js` → `syncCorruption`

### VIS-14
- **KADA** broj akcija koje NISU trigger > 1
- **ONDA** PRIKAŽI sekciju „03 · Istovremeno korišćenje akcija"
- **GDE** `js/summary.js` → `update`

### VIS-15
- **KADA** `trigger` je štiklirano I `Trigger event` (`triggerEvent`) = „Meta ima akciju određenog tipa"
- **ONDA** PRIKAŽI `Uslov nad akcijama mete` (`triggerActionMatch`: „Ima akciju tipa" / „Ima akciju koja nije tipa")
  i `Tip akcije mete` (`triggerActionType`)
- **INAČE** oba se vraćaju na prvu opciju i ne izvoze se (`EXP-01`)
- **ZNAČENJE** „meta" je meta ove akcije, najčešće „Meta je osoba iz akcije #n" (`chooser`); primer: Poisoner
- **GDE** `js/triggers.js` → `syncEvent`

### VIS-16
- **KADA** `chooser` NIJE „Meta je osoba iz akcije #n" (`targetAction:n`)
- **ONDA** PRIKAŽI `Izuzeci — koga ne može da odabere (sem …)` (`targetExceptions`), štikle:
  „Sebe" (`self`), „Žive" (`alive`), „Mrtve" (`dead`), „Igrače na susednim mestima" (`neighbors`),
  „Određeni team" (`team`), „Određeni Character Type" (`characterType`) i „Meta iz akcije #n" (OPT-05);
  koje su dozvoljene određuju VAL-07 i VAL-08
- **INAČE** SAKRIJ i poništi sve izuzetke
- **ZNAČENJE** izuzeci se sabiraju sa tipom biranja: meta je iz grupe `targetWho` I nije ni u jednom izuzetku
  (npr. Empath: „Igrače na susednim mestima" sem „Mrtve"). „Sem svih" ne postoji jer nema smisla.
  „Meta iz akcije #n" je meta te akcije u istom korišćenju (npr. iste noći).
  `repeatLimit` / `repeatCooldown` važe samo između faza (iz noći u noć); u istoj fazi uloga
  može da izabere istog igrača koliko god puta, osim ako to ne zabranjuje izuzetak
- **GDE** `js/targets.js` → `syncExceptions` (poziva se iz `syncWho`, pri promeni `chooser` i pri promeni štikle)
- **NAPOMENA** opcija „Sve osim sebe" je uklonjena iz `targetWho`; zamenjuje je izuzetak „Sebe"

### VIS-17
- **KADA** izuzetak „Određeni team" (`team`) je štikliran
- **ONDA** PRIKAŽI `Team koji ne može da odabere` (`exceptTeam`: Good / Evil)
- **KADA** izuzetak „Određeni Character Type" (`characterType`) je štikliran
- **ONDA** PRIKAŽI `Character Type koji ne može da odabere` (`exceptCharacterType`: Townsfolk / Outsider / Minion / Demon)
- **KADA** izuzetak „Igrače na susednim mestima" (`neighbors`) je štikliran
- **ONDA** PRIKAŽI `Izuzeti susedi — pravac` (`exceptNeighborDirection`), `— udaljenost` (`exceptNeighborDistance`)
  i `— koga na toj udaljenosti?` (`exceptNeighborRange`), sa istim opcijama i značenjem kao VIS-10
- **INAČE** polje se vraća na podrazumevanu vrednost (prazno, „Levo", „Bilo koga do te udaljenosti") i ne izvozi se
- **GDE** `js/targets.js` → `syncExceptions` (`exceptionFields`)

### VIS-18
- **KADA** `targetWho` = „Igrače na susednim mestima" I izuzetak „Igrače na susednim mestima" (`neighbors`) je štikliran
- **ONDA** SAKRIJ `Izuzeti susedi — pravac` (`exceptNeighborDirection`) i `— udaljenost samo preko živih`
  (`exceptNeighborAliveOnly`); PRIKAŽI napomenu da se nasleđuju iz biranja suseda
- **ZNAČENJE** „bira na 2 do 3 mesta od sebe" = susedi do 3 mesta sem suseda do 1 mesta, u istom pravcu
  i sa istim računanjem udaljenosti; skrivena polja se ne izvoze (`EXP-01`)
- **GDE** `js/targets.js` → `syncExceptions`

### VIS-19
- **KADA** `targetWho` = „Igrače na susednim mestima" I `targetCount` = broj igrača u dometu (VAL-02)
- **ONDA** SAKRIJ `Ko bira metu?` (`chooser`): mete su određene, nema izbora (npr. Empath: oba smera, 1 mesto, 2 mete)
- **INAČE** `chooser` se prikazuje (osim uz „Sebe", VIS-11)
- **GDE** `js/targets.js` → `targetsForced`, `syncChooser` (poziva se iz `syncCountLimit`)

### VIS-20
- **KADA** `trigger` je štiklirano I `Trigger event` (`triggerEvent`) ∈ {„Neko poseti metu aktivne akcije",
  „Neko napadne određenu metu", „Meta umre", „Target je određeni team ili Character Type", „Meta ima akciju određenog tipa"}
- **ONDA** PRIKAŽI `Na čiju metu se odnosi trigger?` (`triggerSubject`): „Meta ove akcije" (`self`) i
  „Meta iz akcije #n" (`targetAction:n`, OPT-07)
- **INAČE** `triggerSubject` = `self`
- **ZNAČENJE** opšta opcija za sve trigger evente o meti; npr. Snake Charmer akcija 5:
  „Meta iz akcije #1" + „Target je određeni team…" (Demon) = meta akcije #1 je Demon
- **GDE** `js/triggers.js` → `subjectEvents`, `syncEvent`

### VIS-21
- **KADA** `Tip akcije` (`type`) = „Menjanje uloge"
- **ONDA** PRIKAŽI `U koju ulogu se menja meta?` (`changeRole`): „Uloga vlasnika akcije" (`owner`),
  „Određena uloga" (`named`), „Narator određuje" (`narrator`), „Uloga mete iz akcije #n" (`targetRole:n`, OPT-08)
- **INAČE** `changeRole` = prazno
- **ZNAČENJE** meta akcije dobija novu ulogu; zamena uloga su dve akcije
  (Snake Charmer: Demon → `owner`; sebe → `targetRole:1`). Tim se menja posebnom akcijom „Menjanje tima"
- **GDE** `js/actions.js` → `syncSpecificFields`

### VIS-22
- **KADA** `changeRole` = „Određena uloga" (`named`)
- **ONDA** PRIKAŽI `Ime nove uloge` (`changeRoleName`)
- **GDE** `js/actions.js` → `syncRoleName`

### VIS-23
- **KADA** akcija ima istu grupu polja kao neka akcija iznad: obe su trigger I imaju isti `triggerEvent`
- **ONDA** PRIKAŽI ispod svakog polja te grupe koje je prikazano u obe akcije štiklu „Povezano sa akcijom #k"
  (`triggerEvent`, `triggerSubject`, `triggerTargetTeam`, `triggerTargetCharacterType`, `triggerActionMatch`,
  `triggerActionType`); k je najbliža takva akcija iznad (izvor)
- **INAČE** štikla se ne vidi; veza se raskida (štikla se poništava) tek kad izvor nestane
  (obrisan, nije više trigger, drugi event a `triggerEvent` nije povezan)
- **GDE** `js/links.js` → `groups`, `source`, `sync`

### VIS-24
- **KADA** `infoScopeKind` = „team"
- **ONDA** PRIKAŽI `Koji team?` (`infoScopeTeam`: Good / Evil)
- **KADA** `infoScopeKind` = „characterType"
- **ONDA** PRIKAŽI štikle `Koji Character Type?` (Townsfolk, Outsider, Minion, Demon; VAL-15)
- **INAČE** `infoScopeTeam` = prazno, sve štikle se poništavaju
- **GDE** `js/actions.js` → `syncInfoScope`

### VIS-25
- **KADA** VIS-13 važi I `corruptionMethod` = „Unapred definisana informacija"
- **ONDA** PRIKAŽI `Lažna informacija / rezultat` (`falseInfo`)
- **INAČE** `falseInfo` = prazno (uz „Narator određuje" nema unapred definisanog rezultata)
- **GDE** `js/actions.js` → `syncCorruption`

### VIS-26
- **KADA** VIS-02 važi I `effectDuration` = „Više faza"
- **ONDA** PRIKAŽI `Koliko faza traje efekat?` (`effectDurationPhases`, VAL-16)
- **INAČE** `effectDurationPhases` = 1 i ne izvozi se
- **GDE** `js/actions.js` → `syncDurationPhases`

### VIS-27
- **KADA** VIS-01 važi I `returnType` = „Broj"
- **ONDA** PRIKAŽI `Šta se broji?` (`countWhat`: `players` „Igrače" / `neighborPairs` „Parove susednih igrača"; OPT-11)
- **ZNAČENJE** `players`: broje se igrači o kojima akcija daje informaciju (mete; bez mete svi igrači; uz
  „Ko je posetio metu" / „Koga je meta posetila" posetioci / posećeni) koji ispunjavaju uslov (VIS-12) — Empath;
  `neighborPairs`: broje se parovi susednih igrača (svi igrači) u kojima oba ispunjavaju uslov — Chef
- **INAČE** `countWhat` = `players` i ne izvozi se
- **GDE** `js/actions.js` → `syncReturn`

### VIS-28
- **KADA** VIS-01 važi I `returnType` = „Da/Ne"
- **ONDA** PRIKAŽI `Kada je odgovor DA?` (`boolRule`): `any` bar jedan igrač ispunjava uslov (Fortune Teller),
  `all` svi ispunjavaju uslov, `none` nijedan ne ispunjava uslov, `sameTeam` svi su u istom timu (Seamstress, bez uslova)
- **INAČE** `boolRule` = `any` i ne izvozi se
- **GDE** `js/actions.js` → `syncReturn`

---

## OPT — ponuđene opcije

### OPT-01
- **KADA** `Tim` (`team`) se promeni
- **ONDA** `Character Type` (`characterType`) nudi: Good → Townsfolk, Outsider; Evil → Demon, Minion; bez tima → ništa
- **INAČE** izabrani Character Type ostaje samo ako je i dalje ponuđen
- **GDE** `js/main.js` → `syncCharacterTypes`; isto pravilo i u `js/simple.js` → `syncCharacterTypes`
- **NAPOMENA** ranije „Kategorija" (`category`); stari fajlovi se prevode sa `migrations/migrate.js` (M-03)

### OPT-02
- **KADA** postoji prethodna akcija #n sa `targetType` = „Da"
- **ONDA** DODAJ u `Ko bira metu?` (`chooser`) opciju „Meta je osoba iz akcije #n" (`targetAction:n`)
- **OSVEŽAVA SE** pri dodavanju i brisanju akcije i pri promeni `targetType` bilo koje akcije
- **GDE** `js/actions.js` → `updateReferences`; `js/targets.js` → listener na `targetType`

### OPT-03
- **KADA** postoji prethodna akcija #n (bilo koja)
- **ONDA** DODAJ u `Trigger event` (`triggerEvent`) opciju „Kada se završila akcija #n" (`actionFinished:n`)
- **GDE** `js/actions.js` → `updateFinishedActionOptions`

### OPT-04
- **KADA** se kreira akcija
- **ONDA** `Tip akcije mete` (`triggerActionType`) nudi iste opcije kao `Tip akcije` (`type`), bez praznog izbora
- **GDE** `js/triggers.js` → `setup`

### OPT-05
- **KADA** postoji prethodna akcija #n sa `targetType` = „Da"
- **ONDA** DODAJ u izuzetke opciju „Meta iz akcije #n" (`targetAction:n`)
- **OSVEŽAVA SE** isto kao OPT-02
- **GDE** `js/actions.js` → `updateExceptionOptions`

### OPT-06
- **KADA** se promeni `Koga može da odabere?` (`targetWho`)
- **ONDA** `Team / Character Type ograničenje` (`targetRestriction`) je padajući meni:
  „Samo određeni team" → Good, Evil; „Samo određeni Character Type" → Townsfolk, Outsider, Minion, Demon
- **INAČE** izabrana vrednost ostaje samo ako je i dalje ponuđena
- **ZNAČENJE** nema slobodnog teksta; isto važi za `triggerTargetCharacterType` (fiksne opcije u HTML-u)
- **GDE** `js/targets.js` → `syncRestrictionOptions` (poziva se iz `syncWho`)

### OPT-07
- **KADA** postoji prethodna akcija #n sa `targetType` = „Da"
- **ONDA** DODAJ u `Na čiju metu se odnosi trigger?` (`triggerSubject`) opciju „Meta iz akcije #n" (`targetAction:n`)
- **OSVEŽAVA SE** isto kao OPT-02
- **GDE** `js/actions.js` → `updateTargetRefOptions`

### OPT-08
- **KADA** postoji prethodna akcija #n sa `targetType` = „Da"
- **ONDA** DODAJ u `U koju ulogu se menja meta?` (`changeRole`) opciju „Uloga mete iz akcije #n" (`targetRole:n`)
- **OSVEŽAVA SE** isto kao OPT-02
- **GDE** `js/actions.js` → `updateTargetRefOptions`


### OPT-09
- **KADA** se kreira akcija
- **ONDA** `Trigger event` (`triggerEvent`) nudi i „Početak partije": trigger se pokreće jednom, na početku igre,
  pre prve faze; nema dodatnih polja (kao „Početak faze" i „Kraj faze")
- **NAPOMENA** podrazumevani izbor ostaje „Početak faze" (prva opcija), pa se postojeći fajlovi ne menjaju
- **GDE** `index.html`

### OPT-10
- **KADA** se promeni `Vrsta informacije` (`infoType`)
- **ONDA** `Šta akcija vraća?` (`returnType`) nudi (prvi je podrazumevani):

  | `infoType` | `returnType` |
  |---|---|
  | Nema informacije | Ništa |
  | Uloga mete | Uloga, Broj, Da/Ne |
  | Tim mete | Tim, Broj, Da/Ne |
  | Akcije koje meta može da izvrši | Akcija |
  | Ko je posetio metu | Igrač, Broj, Da/Ne |
  | Koga je meta posetila | Igrač, Broj, Da/Ne |
  | Koja akcija je izvršena nad metom | Akcija |
- **INAČE** izabrani `returnType` ostaje samo ako je i dalje ponuđen
- **ZNAČENJE** `infoType` kaže šta se gleda, `returnType` u kom obliku vlasnik dobija odgovor
- **GDE** `js/actions.js` → `returnOptions`, `syncReturn`

### OPT-11
- **KADA** `infoType` NIJE „Uloga mete" ni „Tim mete"
- **ONDA** `countWhat` NE nudi `neighborPairs` (parovi susednih igrača imaju smisla samo za ulogu / tim)
- **GDE** `js/actions.js` → `returnOptions.pairInfoTypes`, `syncReturn`

### OPT-12
- **KADA** `infoType` = „Tim mete"
- **ONDA** `infoScopeKind` NE nudi „Character Type" (informacija o timu ne otkriva Character Type);
  ako je bio izabran, vraća se na prazno
- **GDE** `js/actions.js` → `syncInfoScope`
---

## VAL — vrednosti

### VAL-01
- **KADA** `targetWho` = „Sebe"
- **ONDA** POSTAVI `targetCount` = 1, max = 1, samo za čitanje
- **GDE** `js/targets.js` → `syncWho`, listener na `targetCount`

### VAL-02
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** OGRANIČI `targetCount` na broj igrača u dometu: (2 za „Oba smera", inače 1) ×
  (`distance` za „Bilo koga do te udaljenosti", inače 1); prazna udaljenost se računa kao 1.
  Veća vrednost se smanjuje, i pri kucanju i pri promeni `direction` / `distance` / `neighborRange`.
  Granica nikad nije veća od 15 (VAL-11)
  Izuzeti susedi uz biranje suseda (VIS-18) se oduzimaju istom formulom (pravac je isti); granica je bar 1
- **NAPOMENA** ostali izuzeci (VIS-16) ne smanjuju ovu granicu
- **GDE** `js/targets.js` → `syncCountLimit`, `neighborCount`

### VAL-03
- **KADA** `targetWho` = „Sebe" ILI mete su određene (VIS-19)
- **ONDA** POSTAVI `chooser` = „Igrač" (skriven je, pa se ne izvozi)
- **GDE** `js/targets.js` → `syncChooser`

### VAL-04
- **KADA** akcija na koju pokazuje `chooser` (`targetAction:n`) se obriše, pomeri ili više ne bira metu
- **ONDA** referenca prati istu akciju i broj se ažurira; ako akcija ne postoji ili ne bira metu → `chooser` = „Igrač"
- **GDE** `js/actions.js` → `updateReferences`

### VAL-05
- **KADA** akcija na koju pokazuje `triggerEvent` (`actionFinished:n`) se obriše ili pomeri
- **ONDA** referenca prati istu akciju i broj se ažurira; ako akcija ne postoji → `triggerEvent` = „Početak faze"
- **GDE** `js/actions.js` → `updateFinishedActionOptions`

### VAL-06
- **KADA** akcija na koju pokazuje štiklirani izuzetak (`targetAction:n`) se obriše, pomeri ili više ne bira metu
- **ONDA** izuzetak prati istu akciju i broj se ažurira; ako akcija ne postoji ili ne bira metu → izuzetak se uklanja
- **GDE** `js/actions.js` → `updateExceptionOptions`

### VAL-07
- **KADA** se promeni `targetWho` ili `chooser`
- **ONDA** štikle izuzetaka koje nemaju smisla uz `targetWho` se ONEMOGUĆE (vidljive, zasivljene) i poniste:

| `targetWho` | dozvoljeni izuzeci |
|---|---|
| Sve | Sebe, Žive, Mrtve, Susedi, Team, Character Type, Meta iz akcije #n |
| Sebe | samo Team i Character Type (npr. bira sebe samo dok je Good / dok nije Demon) |
| Samo određeni team | sve osim Team |
| Samo određeni Character Type | sve, i Team (Pit-Hag menja tim bez promene uloge) |
| Žive / Mrtve | sve osim Žive i Mrtve |
| Igrače na susednim mestima | sve osim Sebe (susedi nikad nisu sama uloga); Susedi samo po VAL-09 |

- **ZNAČENJE** izuzetak iste vrste kao `targetWho` je suvišan ili daje praznu grupu
- **GDE** `js/targets.js` → `allowedExceptions`, `syncExceptions`

### VAL-08
- **KADA** je štikliran izuzetak „Žive" (`alive`)
- **ONDA** ONEMOGUĆI izuzetak „Mrtve" (`dead`), i obrnuto
- **GDE** `js/targets.js` → `syncExceptions`

### VAL-09
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** izuzetak „Igrače na susednim mestima" je dozvoljen samo ako je `neighborRange` = „Bilo koga do te udaljenosti"
  I `distance` ≥ 2 (inače bi izuzeo sve ili ništa); `exceptNeighborDistance` je najviše `distance` − 1
  (veća vrednost se smanjuje)
- **INAČE** štikla je onemogućena i poništena
- **GDE** `js/targets.js` → `syncExceptions`

### VAL-10
- **KADA** `targetWho` = „Igrače na susednim mestima" I `neighborAliveOnly` je štiklirano
- **ONDA** ONEMOGUĆI izuzetke „Žive" i „Mrtve" (meta je uvek živa)
- **GDE** `js/targets.js` → `syncExceptions`

### VAL-11
- **KADA** se unosi `Koliko meta uloga mora da odabere?` (`targetCount`)
- **ONDA** OGRANIČI na ceo broj od 0 do 15 (decimalni se skraćuje, van opsega se svodi na granicu); prazno je dozvoljeno
- **GDE** `index.html` (`min`/`max`); `js/targets.js` → `syncCountLimit`

### VAL-12
- **KADA** je štiklirano „Povezano sa akcijom #k" (VIS-23) na nekom polju
- **ONDA** polje je ONEMOGUĆENO (zasivljeno) i uvek ima vrednost istog polja u akciji #k; svaka promena
  u akciji #k se odmah prenosi (lanac: #4 povezana sa #3, #3 sa #2 → promena u #2 menja sve)
- **ZNAČENJE** sva povezana polja jedne akcije imaju isti izvor. Ako je povezan i `triggerEvent`,
  izvor se pamti: promena eventa gore se prepiše dole i veze ostaju (polja koja se privremeno sakriju
  zadržavaju štiklu)
- **GDE** `js/links.js` → `sync` (poziva se na svaku promenu u akcijama, `js/main.js`, i iz `updateReferences`)

### VAL-13
- **KADA** akcija na koju pokazuje `triggerSubject` (`targetAction:n`) se obriše, pomeri ili više ne bira metu
- **ONDA** referenca prati istu akciju i broj se ažurira; inače `triggerSubject` = „Meta ove akcije"
- **GDE** `js/actions.js` → `updateTargetRefOptions`

### VAL-14
- **KADA** akcija na koju pokazuje `changeRole` (`targetRole:n`) se obriše, pomeri ili više ne bira metu
- **ONDA** referenca prati istu akciju i broj se ažurira; inače `changeRole` = prazno
- **GDE** `js/actions.js` → `updateTargetRefOptions`

### VAL-15
- **KADA** su štiklirana 3 Character Type-a u `Koji Character Type?` (VIS-24)
- **ONDA** četvrta štikla je ONEMOGUĆENA (sva 4 = svi igrači, to nije informacija); odštikliravanje je ponovo omogućava
- **GDE** `js/actions.js` → `syncInfoScope`

### VAL-16
- **KADA** se unosi `Koliko faza traje efekat?` (`effectDurationPhases`)
- **ONDA** OBAVEZNO: ceo broj od 1 do 15 (decimalni se skraćuje, van opsega se svodi na granicu, prazno postaje 1)
- **GDE** `index.html` (`min`/`max`/`value`); `js/actions.js` → `syncDurationPhases`

---

## EXP — izvoz

### EXP-01
- **KADA** polje je skriveno (bilo koje `VIS` pravilo)
- **ONDA** polje se NE izvozi
- **GDE** `js/actions.js` → `read` (`hiddenGroups`)

### EXP-02
- **KADA** `trigger` je štiklirano
- **ONDA** `phase`, `phaseRule`, `phaseN` se NE izvoze
- **GDE** `js/actions.js` → `read`

### EXP-03
- **KADA** postoji bar jedan štiklirani izuzetak I polje izuzetaka je vidljivo
- **ONDA** izvozi se `targetExceptions` kao lista (`"self"`, `"alive"`, `"dead"`, `"neighbors"`, `"team"`,
  `"characterType"`, `"targetAction:n"`), odmah posle `targetWho`; vrednosti izuzetaka (VIS-17) su posebna polja
- **INAČE** `targetExceptions` se NE izvozi
- **GDE** `js/actions.js` → `read`

### EXP-04
- **KADA** `triggerSubject` = „Meta ove akcije" (`self`)
- **ONDA** `triggerSubject` se NE izvozi (podrazumevano; stari fajlovi ostaju isti)
- **GDE** `js/actions.js` → `read`

### EXP-05
- **KADA** akcija ima bar jedno povezano polje (VAL-12) čija je štikla vidljiva
- **ONDA** izvozi se `linkedFields`: `{ "polje": n }`, n = redni broj izvorne akcije
  (npr. `{"triggerTargetCharacterType": 2}`); povezana polja se izvoze i sa svojom vrednošću
- **GDE** `js/links.js` → `read`; `js/actions.js` → `read`

### EXP-06
- **KADA** je štikliran bar jedan Character Type (VIS-24) I polje je vidljivo
- **ONDA** izvozi se `infoScopeCharacterTypes` kao lista (npr. `["Minion", "Demon"]`), odmah posle `infoScopeKind`
- **INAČE** `infoScopeCharacterTypes` se NE izvozi
- **GDE** `js/actions.js` → `withCharacterTypes`

---

## IMP — uvoz

### IMP-01
- **KADA** `targetType` NIJE ∈ {`chooses`, `none`}
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-02
- **KADA** `actionMode` NIJE ∈ {`active`, `passive`}
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-03
- **KADA** `chooser` = `targetAction:n` I n NIJE redni broj neke akcije iznad
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-04
- **KADA** `chooser` = `targetAction:n` I akcija #n NEMA `targetType` = `chooses`
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-05
- **KADA** `triggerEvent` = `actionFinished:n` I n NIJE redni broj neke akcije iznad
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`

### IMP-06
- **KADA** referenca (`chooser` ili `triggerEvent`) posle učitavanja nije prihvaćena u formi
- **ONDA** prekini uvoz sa greškom
- **GDE** `js/import.js` → `load`

### IMP-07
- **UKLONJENO** aplikacija ne prevodi stare zapise; to radi poseban alat `migrations/migrate.js`
  (pravila M-01, M-02 u `migrations/migrations.json`)

### IMP-08
- **KADA** `targetExceptions` nije lista, ili sadrži nešto osim vrednosti iz EXP-03,
  ili n NIJE redni broj akcije iznad, ili akcija #n NEMA `targetType` = `chooses`
- **ONDA** ODBIJ uvoz
- **KADA** izuzetak forma ne prihvata (skriven VIS-16, onemogućen VAL-07 – VAL-10, npr. `alive` i `dead` zajedno),
  ili postoji vrednost izuzetka (`exceptTeam`...) koju forma ne prikazuje (VIS-17, VIS-18),
  ili `exceptNeighborDistance` prelazi granicu iz VAL-09
- **ONDA** prekini uvoz sa greškom
- **GDE** `js/import.js` → `validate`, `apply`

### IMP-09
- **KADA** `targetWho` NIJE jedna od opcija forme (npr. stari zapis „Sve osim sebe")
- **ONDA** ODBIJ uvoz, sa uputstvom da se fajl prevede sa `migrations/migrate.js`
- **GDE** `js/import.js` → `validate` (važi i na jednostavnoj stranici)


### IMP-10
- **KADA** `targetRestriction`, `triggerTargetCharacterType`, `neighborRange`, `exceptTeam`, `exceptCharacterType`,
  `exceptNeighborDirection`, `exceptNeighborRange`, `infoType`, `returnType`, `countWhat`, `boolRule`, `infoScopeKind`,
  `infoScopeTeam`, `effectDuration` ili `effectDurationPhases`
  NIJE jedna od opcija koje forma nudi (OPT-06, OPT-10 – OPT-12, VIS-10, VIS-17)
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `apply` (`targetWho` i `infoType` se upisuju pre ostalih polja, da bi opcije postojale)
### IMP-11
- **KADA** akcija ima `chooser` ≠ „Igrač", a polje je skriveno (VIS-11 „Sebe" ili VIS-19 određene mete)
- **ONDA** prekini uvoz sa greškom (npr. stari Empath sa `"chooser": "Narator"`; fajl se ispravlja ručno)
- **GDE** `js/import.js` → `apply`

### IMP-12
- **KADA** `triggerSubject` = `targetAction:n` ILI `changeRole` = `targetRole:n`, a n NIJE akcija iznad koja bira metu;
  ILI vrednost nije ponuđena; ILI polje nije prikazano (VIS-20, VIS-21, VIS-22)
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`, `apply`

### IMP-13
- **KADA** `linkedFields` nije objekat, polje nije iz VIS-23 grupe, n nije akcija iznad, forma tu vezu ne bi ponudila,
  vrednosti dva polja se razlikuju, ili su polja iste grupe povezana sa različitim akcijama
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`, `apply`; `js/links.js` → `link`

### IMP-14
- **KADA** akcija ima staro polje `infoScope` (slobodan tekst)
- **ONDA** ODBIJ uvoz; „Good"/„Evil" se prevode alatom iz migrations/ (M-13, M-14), ostalo se bira ponovo u formi
- **GDE** `js/import.js` → `validate`

### IMP-15
- **KADA** `infoScopeCharacterTypes` nije lista, ILI sadrži vrednost koja nije Character Type, ILI polje nije prikazano
  (VIS-24), ILI ima više od 3 vrednosti (VAL-15)
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`, `apply`

### IMP-16
- **KADA** akcija ima `type` = „Dobijanje informacije" I nema `returnType`
- **ONDA** ODBIJ uvoz, sa uputstvom da se fajl prevede sa `migrations/migrate.js` (M-18 – M-26 dodaju podrazumevani
  `returnType` po OPT-10; stari „Broj parova team/Character Type" postaje „Tim mete" / „Uloga mete" + Broj + `neighborPairs`)
- **GDE** `js/import.js` → `validate` (važi i na jednostavnoj stranici)

---

## TRN — translator (napredni JSON ↔ jednostavna stranica)

Postoji samo jedan format, napredni JSON. Jednostavna stranica ga prevodi u listu
sposobnosti i razvija nazad pri izvozu ili prelasku stranice.
Sposobnosti su komponente iz biblioteke (CMP); u kodu nema ugrađenih obrazaca.
Komponenta se razvija tako što se njene reference pomere za broj akcija ispred nje
i vrednosti parametara upišu u njihova polja (`expand`); prepoznavanje se izvodi iz toga.

### TRN-01
- **KADA** niz uzastopnih akcija od pozicije *i* je jednak `expand(komponenta, params, i)`, gde su `params`
  vrednosti promenljivih polja pročitane iz samih akcija i ispravne po CMP-04
  (poređenje zanemaruje prazne i `false` vrednosti, `phaseRule` „Svaki put kada je faza aktivna" = prazno,
  `triggerEvent` kad akcija nije trigger, i razliku broj/tekst)
- **ONDA** te akcije se prikazuju kao JEDNA sposobnost (komponenta) sa tim parametrima
- **GDE** `js/translator.js` → `matchAt`, `expand`, `normalize`

### TRN-02
- **UKLONJENO** ugrađeni obrazac `oneOfTwoCharacterType` (Washerwoman); zamenjuje ga komponenta
  iz `components/osnovne.json` (uvozi se u biblioteku, CMP-07)

### TRN-03
- **KADA** akciju nijedna komponenta iz biblioteke ne pokriva
- **ONDA** prikazuje se kao kartica „Napredna akcija", samo za čitanje; u izvozu ostaje nepromenjena osim referenci:
  `chooser` (`targetAction:n`), `triggerEvent` (`actionFinished:n`), `targetExceptions` (`targetAction:n`)
  i „akcije #n" u `falseInfo` se prenumerišu
  kad se sposobnosti dodaju ili obrišu
- **GDE** `js/translator.js` → `toSimple`, `toAdvanced`, `remap`; `js/simple.js` → `renderRaw`

### TRN-04
- **KADA** akcija nema `type` I nijedna akcija ne pokazuje na nju
- **ONDA** izostavlja se iz jednostavnog prikaza (to je prazna podrazumevana akcija napredne forme)
- **GDE** `js/translator.js` → `toSimple`

### TRN-05
- **KADA** se briše sposobnost na čiju akciju pokazuje neka napredna akcija (TRN-03)
- **ONDA** ODBIJ brisanje sa porukom koje sposobnosti je koriste
- **GDE** `js/translator.js` → `dependents`; `js/simple.js` → `removeAbility`

### TRN-06
- **KADA** se pravi napredni JSON na jednostavnoj stranici I broj akcija koje NISU trigger ≤ 1
- **ONDA** `simultaneous` se NE izvozi (isto kao u naprednoj formi)
- **GDE** `js/simple.js` → `collect`

### TRN-07
- **KADA** se reference prenumerišu (TRN-03) ili se traže zavisne akcije (TRN-05)
- **ONDA** računaju se i `triggerSubject` (`targetAction:n`), `changeRole` (`targetRole:n`) i brojevi u `linkedFields`;
  `linkedFields` se u poređenju (TRN-01) poredi po sadržaju
- **GDE** `js/translator.js` → `references`, `remap`, `normalize`

---

## CMP — komponente

Komponenta je trajan, imenovan skup naprednih akcija (sve akcije iz forme), koji jednostavna
stranica prikazuje kao jednu sposobnost, pod njenim nazivom. Format je opisan u `js/library.js`.
Komponenta nije deo uloge: JSON uloge ostaje čist napredni format.

### CMP-01
- **KADA** se otvori bilo koja stranica
- **ONDA** učitava se cela biblioteka iz `localStorage` (`roleBuilder.components`); izbor sposobnosti
  na jednostavnoj stranici nudi sve komponente, a napredna stranica ih prikazuje u „05 · Biblioteka komponenti"
- **INAČE** prazna biblioteka → izbor sposobnosti je onemogućen
- **GDE** `js/library.js`; `js/simple.js` → `fillPicker`; `js/components.js` → `renderLibrary`

### CMP-02
- **KADA** korisnik klikne „Napravi komponentu"
- **ONDA** PRIKAŽI na svakom dozvoljenom polju (CMP-03) štiklu „promenljivo u simple modu"
  i panel „Nova komponenta" (naziv, spisak parametara)
- **ČUVANJE** komponenta su SVE akcije iz forme, redom; akcija ne mora imati izabran `type`
  (npr. akcija koja samo bira metu za trigger akcije ispod). Reference ostaju iste jer i komponenta broji akcije od 1
- **INAČE** (Otkaži / Očisti formu) sve štikle se poništavaju; štikle se nikad ne izvoze
- **GDE** `js/components.js` → `decorate`, `setMode`, `build`

### CMP-03
- **KADA** polje JESTE padajući meni ili broj I NIJE jedno od: `type`, `trigger`, `triggerEvent`, `phaseRule`,
  `uses`, `targetType`, `targetWho`, `chooser`, `infoType`, `corrupted`, `corruptionMethod`, `falseInfo`,
  `effectDuration`, `infoScopeKind`, `returnType`, `boolRule`, `triggerSubject`, `changeRole`, `changeRoleName`
- **ONDA** polje može biti promenljivo (parametar)
- **ZNAČENJE** zabranjena su polja koja menjaju vidljivost drugih polja (struktura se u simple modu ne menja),
  reference između akcija, i slobodan tekst; jedno polje = jedan nezavisan parametar
- **GDE** `js/library.js` → `forbiddenFields`; `js/components.js` → `allowed`

### CMP-04
- **KADA** polje je promenljivo
- **ONDA** parametar dobija ime = `data-key` polja (ako se ponavlja, + broj akcije u komponenti, npr. `targetCount2`);
  padajući meni pamti svoje opcije (bez praznog izbora), broj pamti opseg polja u trenutku čuvanja (`min`/`max`,
  npr. `targetCount` 0–15) i prima ceo broj iz tog opsega ili prazno (bez opsega: ceo broj ≥ 0);
  trenutna vrednost polja je podrazumevana vrednost u simple modu i mora biti ispravna
- **U SIMPLE MODU** kartica sa nazivom komponente; svaki parametar je padajući meni / polje za broj
  sa nazivom polja (`label`, npr. „Akcija 1 · Team / Character Type ograničenje")
- **GDE** `js/components.js` → `collectParams`; `js/translator.js` → `validParamValue`; `js/simple.js` → `renderComponent`

### CMP-05
- **KADA** se komponenta čuva ili uvozi
- **ONDA** ODBIJ ako je naziv prazan
- **NAPOMENA** komponenta nema opis (uklonjen); prikazuje se samo naziv
- **GDE** `js/library.js` → `validate`

### CMP-06
- **KADA** se komponenta čuva ili uvozi
- **ONDA** ODBIJ ako nema akcija, ako akcija pokazuje van komponente, ako parametar pokazuje na polje
  koje akcija nema, ili ako je polje zabranjeno (CMP-03)
- **GDE** `js/library.js` → `validate`

### CMP-07
- **KADA** korisnik uveze fajl biblioteke (`{ "components": [...] }`)
- **ONDA** komponente se dodaju; komponenta sa istim `id` se zamenjuje; ako je bilo koja neispravna, ne uvozi se ništa
- **IZVOZ** „Izvezi biblioteku" preuzima celu biblioteku kao `biblioteka_komponenti.json`
- **BRISANJE** komponenta se briše iz biblioteke uz potvrdu; uloge se ne menjaju, samo se te akcije
  u simple modu više ne prikazuju kao komponenta
- **GDE** `js/library.js` → `importData`, `exportData`, `remove`; `js/components.js`

### CMP-08
- **KADA** više komponenti odgovara akcijama na istoj poziciji
- **ONDA** pobeđuje ona sa više akcija; kod iste dužine, ranije dodata u biblioteku
- **GDE** `js/translator.js` → `toSimple`

### CMP-09
- **KADA** je `targetCount` promenljiv I `targetWho` = „Igrače na susednim mestima"
- **ONDA** ako su mete određene (VIS-19) → ODBIJ čuvanje komponente; inače `max` = broj igrača u dometu − 1
- **ZNAČENJE** promenljivo polje ne sme da promeni vidljivost drugog polja (CMP-03): za veći ili manji broj
  „Ko bira metu?" bi se pojavilo ili nestalo, i komponenta se više ne bi prepoznala
- **GDE** `js/components.js` → `collectParams`, `build`

### CMP-10
- **KADA** polje je povezano sa akcijom iznad (VAL-12) I izvorno polje je promenljivo (lanac: izvor izvora…)
- **ONDA** štikla „promenljivo u simple modu" povezanog polja je štiklirana i zaključana
  („nasleđeno od akcije #k"); polje NIJE poseban parametar i ne prikazuje se u simple modu —
  panel „Nova komponenta" ga navodi ispod parametra (↳); kad se veza raskine, štikla se poništava
- **U SIMPLE MODU** promena parametra se pri razvijanju komponente lančano prepisuje u sva povezana polja
  (`linkedFields`); prepoznavanje (TRN-01) radi isto jer povezana polja uvek imaju vrednost izvora
- **ODBIJ** komponentu (čuvanje / uvoz biblioteke) čiji je parametar na povezanom polju
- **GDE** `js/links.js` → `syncVariable`; `js/components.js` → `collectParams`, `refresh`;
  `js/translator.js` → `expand`, `propagateLinks`; `js/library.js` → `validate`

### CMP-11
- **KADA** se komponenta čuva ili uvozi I neka njena akcija ima `type` = „Dobijanje informacije" bez `returnType`
- **ONDA** ODBIJ (isto kao IMP-16; komponenta napravljena pre uvođenja `returnType` se pravi ponovo
  ili ponovo uvozi iz `components/osnovne.json`)
- **GDE** `js/library.js` → `validate`

---

## NAV — prelazak između stranica

### NAV-01
- **KADA** korisnik klikne „Jednostavna verzija" / „Napredna verzija"
- **ONDA** cela uloga (napredni JSON) se upisuje u `localStorage` (`roleBuilder.handoff`), pa se otvara druga stranica
- **GDE** `js/storage.js` → `bindSwitch`; `js/main.js`, `js/simple.js`

### NAV-02
- **KADA** se stranica učita I u `localStorage` postoji `roleBuilder.handoff`
- **ONDA** uloga se učitava u formu i ključ se BRIŠE (osvežavanje stranice ne vraća staro stanje)
- **INAČE** ako uloga nije ispravna (`IMP` pravila) → poruka o grešci, forma ostaje prazna
- **GDE** `js/storage.js` → `take`; `js/main.js` (`Import.apply`), `js/simple.js` (`load`)
