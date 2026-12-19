// Jednostavna stranica (simple.html): uloga se prikazuje kao lista sposobnosti.
// Stanje je jednostavni model iz Translator.toSimple; napredni JSON se pravi tek
// pri izvozu ili prelasku na naprednu stranicu (Translator.toAdvanced).
(() => {
  const RB = window.RoleBuilder;
  const T = RB.Translator;
  const el = id => document.getElementById(id);

  const form = el('simpleForm');
  const container = el('abilitiesContainer');
  const roleTeam = el('roleTeam');
  const roleCategory = el('roleCategory');
  const textFields = { name: 'roleName', winCondition: 'winCondition', buffs: 'buffs', debuffs: 'debuffs' };

  const emptyState = () => ({ name: '', team: '', category: '', winCondition: '', buffs: '', debuffs: '', abilities: [] });
  let state = emptyState();

  // OPT-01 (ista pravila kao u js/main.js).
  const categoriesByTeam = { Good: ['Townsfolk', 'Outsider'], Evil: ['Demon', 'Minion'] };
  function syncCategories() {
    const options = categoriesByTeam[roleTeam.value] || [];
    roleCategory.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = roleTeam.value ? 'Izaberi kategoriju' : 'Prvo izaberi tim';
    roleCategory.appendChild(placeholder);
    options.forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      roleCategory.appendChild(option);
    });
    roleCategory.value = options.includes(state.category) ? state.category : '';
    state.category = roleCategory.value;
  }

  function writeForm() {
    Object.entries(textFields).forEach(([key, id]) => { el(id).value = state[key] ?? ''; });
    roleTeam.value = state.team ?? '';
    state.team = roleTeam.value;
    syncCategories();
  }

  // --- Prikaz sposobnosti ----------------------------------------------------

  function makeTitle(index, text, badge) {
    const head = document.createElement('div');
    head.className = 'action-title';
    const strong = document.createElement('strong');
    strong.textContent = `Sposobnost ${index + 1} · ${text}`;
    const right = document.createElement('div');
    right.style.cssText = 'display:flex;gap:7px;align-items:center';
    const badgeEl = document.createElement('span');
    badgeEl.className = 'badge';
    badgeEl.textContent = badge;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = 'Ukloni';
    remove.addEventListener('click', () => removeAbility(index));
    right.append(badgeEl, remove);
    head.append(strong, right);
    return head;
  }

  function actionRange(first, count) {
    return count === 1 ? `akcija #${first}` : `akcije #${first}–#${first + count - 1}`;
  }

  function renderPattern(ability, index, firstNumber) {
    const pattern = T.byId[ability.id];
    const card = document.createElement('div');
    card.className = 'action';
    card.appendChild(makeTitle(index, pattern.title, 'Sposobnost'));

    const sentence = document.createElement('p');
    sentence.className = 'ability-sentence';
    pattern.sentence.forEach(part => {
      if (typeof part === 'string') {
        sentence.appendChild(document.createTextNode(part));
        return;
      }
      const def = pattern.params[part.param];
      const select = document.createElement('select');
      select.setAttribute('aria-label', def.label);
      def.options.forEach(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
      });
      select.value = ability.params[part.param];
      select.addEventListener('change', () => { ability.params[part.param] = select.value; });
      sentence.appendChild(select);
    });
    card.appendChild(sentence);

    const size = pattern.expand(ability.params, 0).length;
    const note = document.createElement('p');
    note.className = 'inline-note';
    note.textContent = `U naprednoj verziji: ${actionRange(firstNumber, size)}.`;
    card.appendChild(note);
    return { card, size };
  }

  function renderRaw(ability, index, firstNumber) {
    const card = document.createElement('div');
    card.className = 'action';
    card.appendChild(makeTitle(index, ability.action.type || 'Tip nije izabran', 'Napredna akcija'));

    const list = document.createElement('ul');
    list.className = 'summary-list';
    Object.entries(ability.action).forEach(([key, value]) => {
      if (value === '' || value === false || value === null || value === undefined) return;
      const li = document.createElement('li');
      li.textContent = `${key}: ${value === true ? 'Da' : value}`;
      list.appendChild(li);
    });
    card.appendChild(list);

    const note = document.createElement('p');
    note.className = 'inline-note';
    note.textContent = `Nijedna jednostavna sposobnost ne odgovara ovoj akciji (${actionRange(firstNumber, 1)}). Menja se u naprednoj verziji.`;
    card.appendChild(note);
    return { card, size: 1 };
  }

  function render() {
    container.innerHTML = '';
    if (!state.abilities.length) {
      const empty = document.createElement('p');
      empty.className = 'summary-empty';
      empty.textContent = 'Nema sposobnosti. Izaberi jednu gore i klikni „Dodaj sposobnost".';
      container.appendChild(empty);
      return;
    }
    let number = 1;
    state.abilities.forEach((ability, index) => {
      const { card, size } = ability.kind === 'pattern'
        ? renderPattern(ability, index, number)
        : renderRaw(ability, index, number);
      container.appendChild(card);
      number += size;
    });
  }

  // TRN-05: sposobnost na koju pokazuje napredna akcija ne može da se obriše.
  function removeAbility(index) {
    const blocked = T.dependents(state.abilities, index);
    if (blocked.length) {
      alert(`Ovu sposobnost koriste: ${blocked.map(k => `sposobnost ${k + 1}`).join(', ')}. Prvo ukloni njih ili izmeni ulogu u naprednoj verziji.`);
      return;
    }
    state.abilities.splice(index, 1);
    render();
  }

  // --- Ulaz i izlaz ----------------------------------------------------------

  function load(role) {
    RB.Import.validate(role);
    state = { ...emptyState(), ...T.toSimple(role) };
    writeForm();
    render();
  }

  // Napredni JSON; `simultaneous` se izvozi samo uz više netrigger akcija, kao u naprednoj formi.
  function collect() {
    const role = T.toAdvanced(state);
    if (role.actions.filter(action => !action.trigger).length <= 1) delete role.simultaneous;
    return role;
  }

  Object.entries(textFields).forEach(([key, id]) => {
    el(id).addEventListener('input', () => { state[key] = el(id).value; });
  });
  roleTeam.addEventListener('change', () => { state.team = roleTeam.value; syncCategories(); });
  roleCategory.addEventListener('change', () => { state.category = roleCategory.value; });

  const picker = el('patternPicker');
  T.patterns.forEach(pattern => {
    const option = document.createElement('option');
    option.value = pattern.id;
    option.textContent = pattern.title;
    picker.appendChild(option);
  });
  el('addAbility').addEventListener('click', () => {
    state.abilities.push(T.newAbility(picker.value));
    render();
  });

  form.addEventListener('reset', () => {
    setTimeout(() => { state = emptyState(); writeForm(); render(); }, 0);
  });

  el('importJson').addEventListener('click', () => el('importJsonFile').click());
  el('importJsonFile').addEventListener('change', async event => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    try {
      load(JSON.parse(await file.text()));
    } catch (error) {
      alert(`Neuspešno učitavanje JSON fajla: ${error.message}`);
    }
  });

  el('downloadJson').addEventListener('click', () => {
    try {
      RB.Export.save(collect());
    } catch (error) {
      alert(`Izvoz nije uspeo: ${error.message}`);
    }
  });

  // NAV-01 / NAV-02
  RB.Storage.bindSwitch(el('switchMode'), collect);

  writeForm();
  render();
  const handoff = RB.Storage.take();
  if (handoff) {
    try {
      load(handoff);
    } catch (error) {
      alert(`Uloga sa napredne stranice nije mogla da se učita: ${error.message}`);
    }
  }
})();
