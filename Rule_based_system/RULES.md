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
- **ONDA** PRIKAŽI `Koliko traje efekat akcije?` (`effectDuration`)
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
- **INAČE** SAKRIJ ga; obriši `targetCount`, `chooser`, `targetRestriction`, `repeatLimit`, `repeatCooldown`, `distance`
- **GDE** `js/targets.js` → `syncType`
- **NAPOMENA** grupa „Ograničenje ponavljanja mete" je u HTML-u van ovog bloka, pa ostaje vidljiva i kad je „Ne" (vrednosti se ipak brišu)

### VIS-09
- **KADA** `Koga može da odabere?` (`targetWho`) ∈ {„Samo određeni team", „Samo određeni Character Type"}
- **ONDA** PRIKAŽI `Team / Character Type ograničenje` (`targetRestriction`); opcije po OPT-06
- **GDE** `js/targets.js` → `syncWho`

### VIS-10
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** PRIKAŽI `Pravac biranja suseda` (`direction`) i `Udaljenost` (`distance`)
- **INAČE** `direction` = „Levo", `distance` = prazno
- **GDE** `js/targets.js` → `syncWho`

### VIS-11
- **KADA** `targetWho` = „Sebe"
- **ONDA** SAKRIJ `Koliko meta uloga mora da odabere?` (`targetCount`) i `Ko bira metu?` (`chooser`)
- **GDE** `js/targets.js` → `syncWho`

### VIS-12
- **KADA** `Vrsta informacije` (`infoType`) = „Broj parova team/Character Type"
- **ONDA** PRIKAŽI `O kom team/Character Type ili čemu?` (`infoScope`)
- **GDE** `js/actions.js` → `syncInfoScope`

### VIS-13
- **KADA** `type` = „Dobijanje informacije" I `Korumpiranje informacije` (`corrupted`) je štiklirano
- **ONDA** PRIKAŽI `Kako se određuje lažna informacija?` (`corruptionMethod`) i `Lažna informacija / rezultat` (`falseInfo`)
- **INAČE** `corruptionMethod` = „Narator određuje", `falseInfo` = prazno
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
- **KADA** `targetWho` ∈ {„Sve", „Žive", „Mrtve", „Samo određeni team", „Samo određeni Character Type"}
  I `chooser` NIJE „Meta je osoba iz akcije #n" (`targetAction:n`)
- **ONDA** PRIKAŽI `Izuzeci — koga ne može da odabere` (`targetExceptions`): „Sebe" (`self`) i „Meta iz akcije #n" (OPT-05)
- **INAČE** SAKRIJ i poništi sve izuzetke
- **INAČE** (uz „Sebe" i „Igrače na susednim mestima") izuzeci se ne prikazuju
- **ZNAČENJE** „Meta iz akcije #n" je meta te akcije u istom korišćenju (npr. iste noći).
  `repeatLimit` / `repeatCooldown` važe samo između faza (iz noći u noć); u istoj fazi uloga
  može da izabere istog igrača koliko god puta, osim ako to ne zabranjuje izuzetak
- **GDE** `js/targets.js` → `syncExceptions` (poziva se iz `syncWho` i pri promeni `chooser`)
- **NAPOMENA** opcija „Sve osim sebe" je uklonjena iz `targetWho`; zamenjuje je izuzetak „Sebe"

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

---

## VAL — vrednosti

### VAL-01
- **KADA** `targetWho` = „Sebe"
- **ONDA** POSTAVI `targetCount` = 1, max = 1, samo za čitanje
- **GDE** `js/targets.js` → `syncWho`, listener na `targetCount`

### VAL-02
- **KADA** `targetWho` = „Igrače na susednim mestima"
- **ONDA** OGRANIČI `targetCount` na najviše 2 (veća vrednost se smanjuje na 2, i pri kucanju)
- **GDE** `js/targets.js` → `syncWho`, listener na `targetCount`

### VAL-03
- **KADA** `targetWho` = „Sebe"
- **ONDA** POSTAVI `chooser` = „Igrač"
- **GDE** `js/targets.js` → `syncWho`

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
- **ONDA** izvozi se `targetExceptions` kao lista (`"self"`, `"targetAction:n"`), odmah posle `targetWho`
- **INAČE** `targetExceptions` se NE izvozi
- **GDE** `js/actions.js` → `read`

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
- **KADA** `targetExceptions` nije lista, ili sadrži nešto osim `"self"` i `"targetAction:n"`,
  ili n NIJE redni broj akcije iznad, ili akcija #n NEMA `targetType` = `chooses`
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `validate`; izuzetak koji forma ne prihvati (skriven, VIS-16) prekida uvoz u `apply`

### IMP-09
- **KADA** `targetWho` NIJE jedna od opcija forme (npr. stari zapis „Sve osim sebe")
- **ONDA** ODBIJ uvoz, sa uputstvom da se fajl prevede sa `migrations/migrate.js`
- **GDE** `js/import.js` → `validate` (važi i na jednostavnoj stranici)


### IMP-10
- **KADA** `targetRestriction` ili `triggerTargetCharacterType` NIJE jedna od opcija koje forma nudi (OPT-06)
- **ONDA** ODBIJ uvoz
- **GDE** `js/import.js` → `apply` (`targetWho` se upisuje pre ostalih polja, da bi opcije postojale)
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

---

## CMP — komponente

Komponenta je trajan, imenovan skup naprednih akcija (sve akcije iz forme), koji jednostavna
stranica prikazuje kao jednu sposobnost, pod njenim nazivom. Format je opisan u `js/library.js`.
Komponenta nije deo uloge: JSON uloge ostaje čist napredni format.

### CMP-01
- **KADA** se otvori bilo koja stranica
- **ONDA** učitava se cela biblioteka iz `localStorage` (`roleBuilder.components`); izbor sposobnosti
  na jednostavnoj stranici nudi sve komponente, a napredna stranica ih prikazuje u „06 · Biblioteka komponenti"
- **INAČE** prazna biblioteka → izbor sposobnosti je onemogućen
- **GDE** `js/library.js`; `js/simple.js` → `fillPicker`; `js/components.js` → `renderLibrary`

### CMP-02
- **KADA** korisnik klikne „Napravi komponentu"
- **ONDA** PRIKAŽI na svakom dozvoljenom polju (CMP-03) štiklu „promenljivo u simple modu"
  i panel „Nova komponenta" (naziv, spisak parametara)
- **ČUVANJE** komponenta su SVE akcije iz forme, redom; svaka mora imati izabran `type`.
  Reference ostaju iste jer i komponenta broji akcije od 1
- **INAČE** (Otkaži / Očisti formu) sve štikle se poništavaju; štikle se nikad ne izvoze
- **GDE** `js/components.js` → `decorate`, `setMode`, `build`

### CMP-03
- **KADA** polje JESTE padajući meni ili broj I NIJE jedno od: `type`, `trigger`, `triggerEvent`, `phaseRule`,
  `uses`, `targetType`, `targetWho`, `chooser`, `infoType`, `corrupted`, `falseInfo`, `effectDuration`, `infoScope`
- **ONDA** polje može biti promenljivo (parametar)
- **ZNAČENJE** zabranjena su polja koja menjaju vidljivost drugih polja (struktura se u simple modu ne menja),
  reference između akcija, i slobodan tekst; jedno polje = jedan nezavisan parametar
- **GDE** `js/library.js` → `forbiddenFields`; `js/components.js` → `allowed`

### CMP-04
- **KADA** polje je promenljivo
- **ONDA** parametar dobija ime = `data-key` polja (ako se ponavlja, + broj akcije u komponenti, npr. `targetCount2`);
  padajući meni pamti svoje opcije (bez praznog izbora), broj prima ceo broj ≥ 0 ili prazno;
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
