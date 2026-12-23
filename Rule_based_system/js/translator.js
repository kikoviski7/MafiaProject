// Translator izmedju naprednog JSON-a uloge i jednostavnog prikaza.
//
// Postoji samo jedan format: napredni JSON. Jednostavna stranica ga prevodi u listu
// "sposobnosti" (abilities), a pri izvozu ili prelasku na naprednu stranicu ih razvija
// nazad u akcije.
//
// Sposobnost je jedno od:
//   { kind: 'component', id, params, source } — grupa akcija prepoznata kao komponenta iz biblioteke
//   { kind: 'raw', action, source }           — akcija koju nijedna komponenta ne pokriva
// `source` su redni brojevi (od 1) akcija u ulaznom JSON-u, ili [] za novu sposobnost.
//
// Komponente nisu u kodu: korisnik ih pravi u naprednoj verziji i čuvaju se u biblioteci
// (js/library.js). Komponenta se razvija tako što se njene reference pomere za broj akcija
// ispred nje i parametri upišu u svoja polja (expand). Prepoznavanje razvije komponentu sa
// vrednostima parametara uzetim iz same uloge i uporedi (TRN-01), pa match i expand ne
// mogu da se raziđu.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Translator = (() => {
  const library = () => window.RoleBuilder.Library;

  // --- Poređenje akcija (TRN-01) ---------------------------------------------

  // Svodi akciju na oblik u kom se razlike bez značenja ne vide: prazne i false
  // vrednosti se izbacuju, podrazumevano pravilo faze je isto što i prazno,
  // triggerEvent se ignoriše kad akcija nije trigger, a brojevi se porede kao tekst.
  function normalize(action) {
    const result = {};
    Object.entries(action).forEach(([key, value]) => {
      if (Array.isArray(value)) value = value.join(',');
      else if (value && typeof value === 'object') value = JSON.stringify(Object.entries(value).sort());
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

  // CMP-04: vrednost parametra je ispravna ako je jedna od opcija, odnosno ceo broj ≥ 0 ili prazno.
  function validParamValue(param, value) {
    const text = value === undefined || value === null ? '' : String(value);
    if (param.input === 'select') return param.options.includes(text);
    if (text === '') return true;
    if (!/^\d+$/.test(text)) return false;
    const number = Number(text);
    return number >= (param.min ?? 0) && (param.max === undefined || number <= param.max);
  }

  // --- Reference između akcija -----------------------------------------------

  // Redni brojevi akcija na koje akcija pokazuje.
  function references(action) {
    const refs = [];
    const chooser = String(action.chooser || '');
    const triggerEvent = String(action.triggerEvent || '');
    if (chooser.startsWith('targetAction:')) refs.push(Number(chooser.split(':')[1]));
    if (action.trigger && triggerEvent.startsWith('actionFinished:')) refs.push(Number(triggerEvent.split(':')[1]));
    (action.targetExceptions || []).forEach(value => {
      if (String(value).startsWith('targetAction:')) refs.push(Number(value.split(':')[1]));
    });
    // TRN-07: meta triggera, nova uloga i povezana polja takođe pokazuju na akcije.
    if (String(action.triggerSubject || '').startsWith('targetAction:')) refs.push(Number(action.triggerSubject.split(':')[1]));
    if (String(action.changeRole || '').startsWith('targetRole:')) refs.push(Number(action.changeRole.split(':')[1]));
    Object.values(action.linkedFields || {}).forEach(number => refs.push(Number(number)));
    if (typeof action.falseInfo === 'string') {
      [...action.falseInfo.matchAll(/akcij\w* #(\d+)/gi)].forEach(m => refs.push(Number(m[1])));
    }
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
    if (Array.isArray(copy.targetExceptions)) {
      copy.targetExceptions = copy.targetExceptions.map(value => (String(value).startsWith('targetAction:')
        ? `targetAction:${lookup(Number(value.split(':')[1]))}` : value));
    }
    if (String(copy.triggerSubject || '').startsWith('targetAction:')) {
      copy.triggerSubject = `targetAction:${lookup(Number(copy.triggerSubject.split(':')[1]))}`;
    }
    if (String(copy.changeRole || '').startsWith('targetRole:')) {
      copy.changeRole = `targetRole:${lookup(Number(copy.changeRole.split(':')[1]))}`;
    }
    if (copy.linkedFields && typeof copy.linkedFields === 'object') {
      copy.linkedFields = Object.fromEntries(Object.entries(copy.linkedFields)
        .map(([key, number]) => [key, lookup(Number(number))]));
    }
    if (typeof copy.falseInfo === 'string') {
      copy.falseInfo = copy.falseInfo.replace(/(akcij\w* #)(\d+)/gi,
        (whole, prefix, number) => prefix + lookup(Number(number)));
    }
    return copy;
  }

  // Pomera sve reference akcija za `offset` (komponenta broji od 1, uloga od offset + 1).
  function shift(actions, offset) {
    const map = {};
    actions.forEach((_, k) => { map[k + 1] = offset + k + 1; });
    return actions.map((action, k) => remap(action, map, offset + k + 1));
  }

  // --- Komponente ------------------------------------------------------------

  // Komponenta -> akcije uloge koje počinju posle `offset` akcija.
  function expand(component, params, offset) {
    const actions = component.actions.map(action => ({ ...action }));
    component.params.forEach(param => {
      actions[param.action - 1][param.field] = params[param.name] ?? '';
    });
    propagateLinks(actions);
    return shift(actions, offset);
  }

  // CMP-10 / VAL-12: povezana polja (linkedFields) dobijaju vrednost izvora; izvor je uvek
  // iznad, pa redom prolazak menja ceo lanac. Brojevi su lokalni (od 1, pre shift-a).
  function propagateLinks(actions) {
    actions.forEach(action => {
      Object.entries(action.linkedFields || {}).forEach(([field, number]) => {
        const source = actions[Number(number) - 1];
        if (!source) return;
        if (field in source) action[field] = source[field];
        else delete action[field];
      });
    });
  }

  // Da li akcije od pozicije `index` odgovaraju komponenti? Vraća vrednosti parametara ili null.
  function matchAt(component, actions, index) {
    const size = component.actions.length;
    if (index + size > actions.length) return null;

    const params = {};
    for (const param of component.params) {
      const value = actions[index + param.action - 1][param.field];
      if (!validParamValue(param, value)) return null;
      params[param.name] = value === undefined ? '' : String(value);
    }

    const expected = expand(component, params, index);
    return expected.every((action, k) => sameAction(action, actions[index + k])) ? params : null;
  }

  // Komponenta za sposobnost; baca grešku ako je u međuvremenu obrisana iz biblioteke.
  function componentFor(ability) {
    const component = library().get(ability.id);
    if (!component) throw new Error(`Komponenta „${ability.name || ability.id}" više ne postoji u biblioteci.`);
    return component;
  }

  // --- Javni API -------------------------------------------------------------

  // Napredni JSON -> jednostavni model.
  function toSimple(role) {
    const { actions = [], ...rest } = role;
    const referenced = new Set(actions.flatMap(references));
    const components = library().all();
    const abilities = [];

    let index = 0;
    while (index < actions.length) {
      // CMP-08: na istoj poziciji pobeđuje duža komponenta, pa ranije dodata.
      let found = null;
      components.forEach(component => {
        if (found && found.component.actions.length >= component.actions.length) return;
        const params = matchAt(component, actions, index);
        if (params) found = { component, params };
      });

      if (found) {
        const size = found.component.actions.length;
        abilities.push({
          kind: 'component',
          id: found.component.id,
          name: found.component.name,
          params: found.params,
          source: Array.from({ length: size }, (_, k) => index + k + 1)
        });
        index += size;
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
      const produced = ability.kind === 'component'
        ? expand(componentFor(ability), ability.params, offset)
        : [ability.action];
      (ability.source || []).forEach((old, k) => { map[old] = offset + k + 1; });
      produced.forEach(action => built.push({ action, raw: ability.kind === 'raw' }));
    });

    // Komponente već prave ispravne reference; prepisuju se samo napredne akcije.
    const actions = built.map(({ action, raw }, k) => (raw ? remap(action, map, k + 1) : action));
    return { ...rest, actions };
  }

  // Broj akcija u koje se sposobnost razvija.
  function size(ability) {
    return ability.kind === 'component' ? componentFor(ability).actions.length : 1;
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

  // Nova sposobnost iz komponente: parametri dobijaju vrednosti zapisane u komponenti.
  function newAbility(id) {
    const component = library().get(id);
    const params = Object.fromEntries(component.params.map(param => {
      const value = component.actions[param.action - 1][param.field];
      return [param.name, value === undefined ? '' : String(value)];
    }));
    return { kind: 'component', id, name: component.name, params, source: [] };
  }

  return {
    toSimple, toAdvanced, expand, matchAt, size, dependents, newAbility, references, validParamValue
  };
})();
