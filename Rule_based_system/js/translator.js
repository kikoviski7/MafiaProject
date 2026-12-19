// Translator izmedju naprednog JSON-a uloge i jednostavnog prikaza.
//
// Postoji samo jedan format: napredni JSON. Jednostavna stranica ga prevodi u listu
// "sposobnosti" (abilities), a pri izvozu ili prelasku na naprednu stranicu ih razvija
// nazad u akcije.
//
// Sposobnost je jedno od:
//   { kind: 'pattern', id, params, source }  — grupa akcija prepoznata kao obrazac
//   { kind: 'raw', action, source }          — akcija koju nijedan obrazac ne pokriva
// `source` su redni brojevi (od 1) akcija u ulaznom JSON-u, ili [] za novu sposobnost.
//
// Obrazac definiše samo `expand(params, offset)`. Prepoznavanje isproba sve kombinacije
// vrednosti parametara, razvije obrazac i uporedi rezultat sa akcijama (TRN-01), pa
// `match` i `expand` ne mogu da se raziđu.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Translator = (() => {
  const characterTypes = ['Townsfolk', 'Outsider', 'Minion', 'Demon'];

  const patterns = [
    {
      // Washerwoman / Librarian / Investigator: "1 of 2" je fiksno, menja se samo character type.
      id: 'oneOfTwoCharacterType',
      title: '1 od 2 igrača je određeni character type',
      params: {
        characterType: { label: 'Character type', options: characterTypes, default: 'Townsfolk' }
      },
      sentence: ['You start knowing that 1 of 2 players is a particular ', { param: 'characterType' }, '.'],
      // offset = broj akcija pre ove grupe; akcija k grupe ima redni broj offset + k.
      expand({ characterType }, offset) {
        const n = k => offset + k;
        return [
          {
            type: 'Dobijanje informacije',
            trigger: false,
            triggerEvent: 'Početak faze',
            phase: 'night',
            phaseRule: 'Svaki put kada je faza aktivna',
            uses: 'Jednom',
            targetType: 'chooses',
            targetWho: 'Samo određeni team',
            targetRestriction: characterType,
            targetCount: '1',
            actionMode: 'passive',
            chooser: 'Narator',
            repeatLimit: '',
            repeatCooldown: '',
            infoType: 'Uloga mete',
            corrupted: false
          },
          {
            type: 'Korumpiranje',
            trigger: true,
            triggerEvent: `actionFinished:${n(1)}`,
            uses: 'Jednom',
            effectDuration: 'do kraja faze',
            targetType: 'chooses',
            targetWho: 'Sebe',
            actionMode: 'passive',
            repeatLimit: '',
            repeatCooldown: ''
          },
          {
            type: 'Dobijanje informacije',
            trigger: true,
            triggerEvent: `actionFinished:${n(2)}`,
            uses: 'Jednom',
            targetType: 'chooses',
            targetWho: 'Sve osim sebe',
            targetCount: '1',
            actionMode: 'passive',
            chooser: 'Narator',
            repeatLimit: '',
            repeatCooldown: '',
            infoType: 'Uloga mete',
            corrupted: true,
            corruptionMethod: 'Unapred definisana informacija',
            falseInfo: `Rezultat iz akcije #${n(1)}`
          }
        ];
      }
    }
  ];

  const byId = Object.fromEntries(patterns.map(pattern => [pattern.id, pattern]));

  // --- Poređenje akcija (TRN-01) ---------------------------------------------

  // Svodi akciju na oblik u kom se razlike bez značenja ne vide: prazne i false
  // vrednosti se izbacuju, podrazumevano pravilo faze je isto što i prazno,
  // triggerEvent se ignoriše kad akcija nije trigger, a brojevi se porede kao tekst.
  function normalize(action) {
    const result = {};
    Object.entries(action).forEach(([key, value]) => {
      if (value === '' || value === null || value === undefined || value === false) return;
      result[key] = String(value);
    });
    if (result.phaseRule === 'Svaki put kada je faza aktivna') delete result.phaseRule;
    if (!result.trigger) delete result.triggerEvent;
    return result;
  }

  function sameAction(a, b) {
    const x = normalize(a);
    const y = normalize(b);
    const keys = Object.keys(x);
    return keys.length === Object.keys(y).length && keys.every(key => x[key] === y[key]);
  }

  function paramCombinations(pattern) {
    return Object.entries(pattern.params).reduce(
      (combos, [name, def]) => combos.flatMap(combo => def.options.map(option => ({ ...combo, [name]: option }))),
      [{}]
    );
  }

  function matchAt(pattern, actions, index) {
    for (const params of paramCombinations(pattern)) {
      const expected = pattern.expand(params, index);
      if (index + expected.length > actions.length) continue;
      if (expected.every((action, k) => sameAction(action, actions[index + k]))) {
        return { params, size: expected.length };
      }
    }
    return null;
  }

  // --- Reference između akcija -----------------------------------------------

  // Redni brojevi akcija na koje akcija pokazuje.
  function references(action) {
    const refs = [];
    const chooser = String(action.chooser || '');
    const triggerEvent = String(action.triggerEvent || '');
    if (chooser.startsWith('targetAction:')) refs.push(Number(chooser.split(':')[1]));
    if (action.trigger && triggerEvent.startsWith('actionFinished:')) refs.push(Number(triggerEvent.split(':')[1]));
    return refs;
  }

  // Prepisuje reference po mapi stari broj -> novi broj (TRN-03).
  function remap(action, map, position) {
    const copy = { ...action };
    const lookup = old => {
      if (!(old in map)) {
        throw new Error(`Akcija #${position} pokazuje na akciju koja više ne postoji.`);
      }
      return map[old];
    };
    if (String(copy.chooser || '').startsWith('targetAction:')) {
      copy.chooser = `targetAction:${lookup(Number(copy.chooser.split(':')[1]))}`;
    }
    if (copy.trigger && String(copy.triggerEvent || '').startsWith('actionFinished:')) {
      copy.triggerEvent = `actionFinished:${lookup(Number(copy.triggerEvent.split(':')[1]))}`;
    }
    if (typeof copy.falseInfo === 'string') {
      copy.falseInfo = copy.falseInfo.replace(/(akcij\w* #)(\d+)/gi,
        (whole, prefix, number) => (number in map ? prefix + map[number] : whole));
    }
    return copy;
  }

  // --- Javni API -------------------------------------------------------------

  // Napredni JSON -> jednostavni model.
  function toSimple(role) {
    const { actions = [], ...rest } = role;
    const referenced = new Set(actions.flatMap(references));
    const abilities = [];

    let index = 0;
    while (index < actions.length) {
      let found = null;
      for (const pattern of patterns) {
        const match = matchAt(pattern, actions, index);
        if (match) { found = { pattern, ...match }; break; }
      }

      if (found) {
        abilities.push({
          kind: 'pattern',
          id: found.pattern.id,
          params: found.params,
          source: Array.from({ length: found.size }, (_, k) => index + k + 1)
        });
        index += found.size;
        continue;
      }

      const action = actions[index];
      // TRN-04: potpuno prazna akcija (bez tipa) na koju niko ne pokazuje se izostavlja.
      if (action.type || referenced.has(index + 1)) {
        abilities.push({ kind: 'raw', action, source: [index + 1] });
      }
      index += 1;
    }

    return { ...rest, abilities };
  }

  // Jednostavni model -> napredni JSON.
  function toAdvanced(simple) {
    const { abilities = [], ...rest } = simple;
    const map = {};
    const built = [];

    abilities.forEach(ability => {
      const offset = built.length;
      const produced = ability.kind === 'pattern'
        ? byId[ability.id].expand(ability.params, offset)
        : [ability.action];
      (ability.source || []).forEach((old, k) => { map[old] = offset + k + 1; });
      produced.forEach(action => built.push({ action, raw: ability.kind === 'raw' }));
    });

    // Obrasci već prave ispravne reference; prepisuju se samo napredne akcije.
    const actions = built.map(({ action, raw }, k) => (raw ? remap(action, map, k + 1) : action));
    return { ...rest, actions };
  }

  // Indeksi sposobnosti koje bi ostale bez reference kad se sposobnost `index` obriše.
  function dependents(abilities, index) {
    const removed = new Set(abilities[index].source || []);
    return abilities
      .map((ability, k) => ({ ability, k }))
      .filter(({ ability, k }) => k !== index && ability.kind === 'raw'
        && references(ability.action).some(ref => removed.has(ref)))
      .map(({ k }) => k);
  }

  function newAbility(id) {
    const pattern = byId[id];
    const params = Object.fromEntries(
      Object.entries(pattern.params).map(([name, def]) => [name, def.default ?? def.options[0]])
    );
    return { kind: 'pattern', id, params, source: [] };
  }

  return { patterns, byId, characterTypes, toSimple, toAdvanced, dependents, newAbility, references };
})();
