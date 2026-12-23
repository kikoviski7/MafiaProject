// Napredna stranica: pravljenje komponenti od akcija i prikaz biblioteke (CMP pravila).
//
// Komponenta se pravi od SVIH akcija u formi (CMP-02). U režimu "Napravi komponentu" svako
// polje koje sme da bude promenljivo dobija štiklu "promenljivo u simple modu". Ove štikle
// nisu deo uloge i ne izvoze se.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Components = (() => {
  const RB = window.RoleBuilder;
  const el = id => document.getElementById(id);

  // CMP-03: promenljivo može biti samo polje sa ponuđenim opcijama ili broj,
  // i koje nije na listi zabranjenih.
  function allowed(element) {
    if (RB.Library.forbiddenFields.includes(element.dataset.key)) return false;
    return element.tagName === 'SELECT' || (element.tagName === 'INPUT' && element.type === 'number');
  }

  // Dodaje štikle režima komponente u karticu akcije (poziva Actions.setup).
  function decorate(card) {
    card.querySelectorAll('[data-key]').forEach(element => {
      if (!allowed(element)) return;
      const field = element.closest('.field');
      const label = field.querySelector('label');
      const toggle = document.createElement('label');
      toggle.className = 'check cmp-only variable-toggle';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'variableField';
      box.dataset.field = element.dataset.key;
      box.dataset.label = label ? label.textContent.trim() : element.dataset.key;
      toggle.append(box, ' promenljivo u simple modu');
      if (label) label.after(toggle); else field.prepend(toggle);
    });
  }

  // --- Režim pravljenja -------------------------------------------------------

  const form = () => RB.form;
  const active = () => form().classList.contains('component-mode');

  function setMode(on) {
    form().classList.toggle('component-mode', on);
    el('toggleComponentMode').textContent = on ? 'Otkaži komponentu' : 'Napravi komponentu';
    if (!on) {
      form().querySelectorAll('.variableField').forEach(box => { box.checked = false; });
      el('componentName').value = '';
      el('componentError').textContent = '';
    }
    refresh();
  }

  // Parametri iz štikliranih polja; skrivena polja se ne računaju.
  function collectParams() {
    const params = [];
    [...RB.container.querySelectorAll('.action')].forEach((card, k) => {
      card.querySelectorAll('.variableField:checked').forEach(box => {
        const element = card.querySelector(`[data-key="${box.dataset.field}"]`);
        if (element.closest('[hidden]')) return;
        // CMP-10: povezano polje prati parametar izvora, nije poseban parametar.
        if (box._inherited) return;
        const param = {
          name: box.dataset.field,
          action: k + 1,
          field: box.dataset.field,
          label: `Akcija ${k + 1} · ${box.dataset.label}`,
          input: element.tagName === 'SELECT' ? 'select' : 'number'
        };
        if (param.input === 'select') {
          param.options = [...element.options].map(option => option.value).filter(value => value !== '');
        } else {
          // CMP-04: opseg broja je opseg polja u formi u trenutku čuvanja (npr. targetCount 0–15).
          if (element.min !== '') param.min = Number(element.min);
          if (element.max !== '') param.max = Number(element.max);
          // CMP-09: broj meta uz susede ne sme da promeni vidljivost "Ko bira metu?" (VIS-19).
          if (param.field === 'targetCount' && RB.Targets.isNeighbors(card)) {
            if (RB.Targets.targetsForced(card)) {
              param.error = `${param.label}: ne može biti promenljivo kad uloga bira sve igrače u dometu ` +
                '(„Ko bira metu?" bi se pojavilo za manji broj).';
            } else {
              param.max = RB.Targets.neighborCount(card) - 1;
            }
          }
        }
        params.push({ param, element });
      });
    });
    // Ime je data-key polja; ako se ponavlja, dobija broj akcije (npr. targetCount2).
    const counts = {};
    params.forEach(({ param }) => { counts[param.name] = (counts[param.name] || 0) + 1; });
    params.forEach(({ param }) => { if (counts[param.name] > 1) param.name += param.action; });
    return params;
  }

  // Osvežava spisak parametara u panelu "Nova komponenta".
  function refresh() {
    const list = el('componentParams');
    if (!list) return;
    list.innerHTML = '';
    if (!active()) return;
    const params = collectParams();
    if (!params.length) {
      const li = document.createElement('li');
      li.className = 'summary-empty';
      li.textContent = 'Nema promenljivih polja; komponenta će u simple modu biti samo naziv.';
      list.appendChild(li);
      return;
    }
    params.forEach(({ param }) => {
      const li = document.createElement('li');
      li.textContent = param.label;
      list.appendChild(li);
    });
    // CMP-10: povezana polja koja se menjaju zajedno sa parametrom iznad.
    [...RB.container.querySelectorAll('.action')].forEach((card, k) => {
      card.querySelectorAll('.variableField:checked').forEach(box => {
        const element = card.querySelector(`[data-key="${box.dataset.field}"]`);
        if (!box._inherited || element.closest('[hidden]')) return;
        const li = document.createElement('li');
        li.className = 'summary-empty';
        li.textContent = `↳ Akcija ${k + 1} · ${box.dataset.label} (povezano, menja se sa poljem iznad)`;
        list.appendChild(li);
      });
    });
  }

  function build() {
    // CMP-02: komponenta su sve akcije iz forme.
    const { actions } = RB.Export.collect();
    if (!actions.length) throw new Error('Forma nema nijednu akciju.');

    const params = collectParams().map(({ param, element }) => {
      if (param.error) throw new Error(param.error);
      if (!(param.field in actions[param.action - 1])) {
        throw new Error(`${param.label}: polje se ne izvozi, pa ne može biti promenljivo.`);
      }
      if (!RB.Translator.validParamValue(param, element.value)) {
        throw new Error(`${param.label}: izaberi vrednost (ona je podrazumevana u simple modu).`);
      }
      return param;
    });

    return {
      id: RB.Library.newId(),
      name: el('componentName').value.trim(),
      params,
      actions
    };
  }

  function save() {
    try {
      const component = build();
      RB.Library.add(component);
      setMode(false);
      alert(`Komponenta „${component.name}" je sačuvana u biblioteci.`);
    } catch (error) {
      el('componentError').textContent = error.message;
    }
  }

  // --- Biblioteka ---------------------------------------------------------------

  function renderLibrary() {
    const container = el('libraryList');
    const components = RB.Library.all();
    el('libraryCount').textContent = `${components.length} komponenti`;
    container.innerHTML = '';
    if (!components.length) {
      const empty = document.createElement('p');
      empty.className = 'summary-empty';
      empty.textContent = 'Biblioteka je prazna. Napravi komponentu od akcija ili uvezi fajl biblioteke.';
      container.appendChild(empty);
      return;
    }
    components.forEach(component => {
      const box = document.createElement('div');
      box.className = 'summary-card library-item';
      const head = document.createElement('div');
      head.className = 'action-title';
      const strong = document.createElement('strong');
      strong.textContent = component.name;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = 'Obriši';
      remove.addEventListener('click', () => {
        if (confirm(`Obrisati komponentu „${component.name}" iz biblioteke? Uloge ostaju iste, ali se u simple modu više neće prikazivati kao ova komponenta.`)) {
          RB.Library.remove(component.id);
        }
      });
      head.append(strong, remove);
      const meta = document.createElement('p');
      meta.className = 'inline-note';
      const names = component.params.map(param => param.label).join(', ');
      meta.textContent = `${component.actions.length} akcija · parametri: ${names || 'nema'}`;
      box.append(head, meta);
      container.appendChild(box);
    });
  }

  function exportLibrary() {
    const blob = new Blob([JSON.stringify(RB.Library.exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'biblioteka_komponenti.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importLibrary(file) {
    try {
      const count = RB.Library.importData(JSON.parse(await file.text()));
      alert(`Uvezeno komponenti: ${count}.`);
    } catch (error) {
      alert(`Biblioteka nije uvezena: ${error.message}`);
    }
  }

  function init() {
    el('toggleComponentMode').addEventListener('click', () => setMode(!active()));
    el('saveComponent').addEventListener('click', save);
    el('cancelComponent').addEventListener('click', () => setMode(false));
    form().addEventListener('change', refresh);
    form().addEventListener('reset', () => setMode(false));

    el('exportLibrary').addEventListener('click', exportLibrary);
    el('importLibrary').addEventListener('click', () => el('importLibraryFile').click());
    el('importLibraryFile').addEventListener('change', async event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (file) await importLibrary(file);
    });

    RB.Library.onChange(renderLibrary);
    renderLibrary();
  }

  return { decorate, init, refresh };
})();
