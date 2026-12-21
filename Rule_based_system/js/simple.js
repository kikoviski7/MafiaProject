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
  const roleCharacterType = el('roleCharacterType');
  const textFields = { name: 'roleName', winCondition: 'winCondition', buffs: 'buffs', debuffs: 'debuffs' };

  const emptyState = () => ({ name: '', team: '', characterType: '', winCondition: '', buffs: '', debuffs: '', abilities: [] });
  let state = emptyState();

  // OPT-01 (ista pravila kao u js/main.js).
  const characterTypesByTeam = { Good: ['Townsfolk', 'Outsider'], Evil: ['Demon', 'Minion'] };
  function syncCharacterTypes() {
    const options = characterTypesByTeam[roleTeam.value] || [];
    roleCharacterType.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = roleTeam.value ? 'Izaberi Character Type' : 'Prvo izaberi tim';
    roleCharacterType.appendChild(placeholder);
    options.forEach(characterType => {
      const option = document.createElement('option');
      option.value = characterType;
      option.textContent = characterType;
      roleCharacterType.appendChild(option);
    });
    roleCharacterType.value = options.includes(state.characterType) ? state.characterType : '';
    state.characterType = roleCharacterType.value;
  }

  function writeForm() {
    Object.entries(textFields).forEach(([key, id]) => { el(id).value = state[key] ?? ''; });
    roleTeam.value = state.team ?? '';
    state.team = roleTeam.value;
    syncCharacterTypes();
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

  // Padajući meni ili polje za broj za jedan parametar komponente.
  function paramInput(ability, param) {
    let input;
    if (param.input === 'select') {
      input = document.createElement('select');
      param.options.forEach(value => input.appendChild(new Option(value, value)));
    } else {
      input = document.createElement('input');
      input.type = 'number';
      input.min = String(param.min ?? 0);
      if (param.max !== undefined) input.max = String(param.max);
      input.step = '1';
      input.className = 'ability-number';
    }
    input.setAttribute('aria-label', param.label);
    input.title = param.label;
    input.value = ability.params[param.name] ?? '';
    input.addEventListener('change', () => {
      if (param.input === 'number' && !T.validParamValue(param, input.value)) {
        input.value = ability.params[param.name] ?? '';
        return;
      }
      ability.params[param.name] = input.value;
    });
    return input;
  }

  // CMP-04: komponenta se prikazuje kao naziv; svaki parametar je polje sa nazivom polja
  // iz napredne forme (padajući meni ili broj).
  function renderComponent(ability, index, firstNumber) {
    const component = RB.Library.get(ability.id);
    const card = document.createElement('div');
    card.className = 'action';
    card.appendChild(makeTitle(index, component.name, 'Komponenta'));

    if (component.params.length) {
      const grid = document.createElement('div');
      grid.className = 'grid ability-params';
      component.params.forEach(param => {
        const field = document.createElement('div');
        field.className = 'field';
        const label = document.createElement('label');
        label.textContent = param.label;
        field.append(label, paramInput(ability, param));
        grid.appendChild(field);
      });
      card.appendChild(grid);
    }

    const size = component.actions.length;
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
    note.textContent = `Nijedna komponenta iz biblioteke ne odgovara ovoj akciji (${actionRange(firstNumber, 1)}). Menja se u naprednoj verziji.`;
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
      const { card, size } = ability.kind === 'component'
        ? renderComponent(ability, index, number)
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
  roleTeam.addEventListener('change', () => { state.team = roleTeam.value; syncCharacterTypes(); });
  roleCharacterType.addEventListener('change', () => { state.characterType = roleCharacterType.value; });

  // CMP-01: izbor nudi sve komponente iz biblioteke.
  const picker = el('componentPicker');
  const addButton = el('addAbility');
  function fillPicker() {
    const components = RB.Library.all();
    picker.innerHTML = '';
    components.forEach(component => picker.appendChild(new Option(component.name, component.id)));
    if (!components.length) picker.appendChild(new Option('Biblioteka je prazna', ''));
    picker.disabled = addButton.disabled = !components.length;
  }
  fillPicker();
  addButton.addEventListener('click', () => {
    if (!picker.value) return;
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
