// Povezana polja (VIS-23, VAL-12): kad akcija otvara ista polja kao neka akcija iznad nje,
// svako takvo polje dobija štiklu "povezano sa akcijom #n". Povezano polje je zaključano
// i uvek ima vrednost istog polja u izvornoj akciji; promena gore menja sve povezane akcije.
//
// Grupa određuje kada su dve akcije "iste": `key(card)` vraća isti ključ (null = nije u grupi).
// Izvor je najbliža akcija iznad sa istim ključem. Ako je `anchor` polje povezano, izvor se
// pamti, pa promena anchor polja gore ne raskida vezu (anchor se prepiše i ključevi ostanu isti).
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Links = {
  groups: [
    {
      // Isti trigger event -> otvaraju se ista trigger polja.
      key: card => (card.querySelector('[data-key="trigger"]').checked
        ? card.querySelector('[data-key="triggerEvent"]').value
        : null),
      anchor: 'triggerEvent',
      fields: ['triggerEvent', 'triggerSubject', 'triggerTargetTeam', 'triggerTargetCharacterType',
        'triggerActionMatch', 'triggerActionType']
    }
  ],

  syncing: false,

  get fields() {
    return this.groups.flatMap(group => group.fields);
  },

  setup(card) {
    card._linkSources = [];
    this.groups.forEach(group => group.fields.forEach(key => {
      const element = card.querySelector(`[data-key="${key}"]`);
      const field = element.closest('.field');
      const toggle = document.createElement('label');
      toggle.className = 'check link-toggle';
      toggle.hidden = true;
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'linkField';
      box.dataset.link = key;
      const text = document.createElement('span');
      toggle.append(box, text);
      field.appendChild(toggle);
      box.addEventListener('change', () => this.sync());
    }));
  },

  box(card, key) {
    return card.querySelector(`.linkField[data-link="${key}"]`);
  },

  visible(element) {
    return !element.closest('[hidden]');
  },

  // Izvorna akcija za grupu, ili null.
  source(card, cards, index, group, groupIndex) {
    const key = group.key(card);
    if (key === null) return null;
    const stored = card._linkSources[groupIndex];
    const storedIndex = cards.indexOf(stored);
    const anyLinked = group.fields.some(field => this.box(card, field).checked);
    const anchorLinked = group.anchor && this.box(card, group.anchor).checked;
    if (anyLinked && storedIndex >= 0 && storedIndex < index) {
      const storedKey = group.key(stored);
      if (storedKey !== null && (storedKey === key || anchorLinked)) return stored;
    }
    for (let k = index - 1; k >= 0; k--) {
      if (group.key(cards[k]) === key) return cards[k];
    }
    return null;
  },

  // VAL-12: prepisuje vrednosti od gornjih akcija ka donjim (izvor je uvek iznad, pa je
  // već sinhronizovan) i osvežava vidljivost štikli (VIS-23).
  sync() {
    if (this.syncing || !window.RoleBuilder.container) return;
    this.syncing = true;
    try {
      const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
      cards.forEach((card, index) => {
        this.groups.forEach((group, groupIndex) => {
          group.fields.forEach(key => {
            // Izvor se računa za svako polje: prepisan anchor može da otvori ili sakrije polja.
            const source = this.source(card, cards, index, group, groupIndex);
            card._linkSources[groupIndex] = source;
            const element = card.querySelector(`[data-key="${key}"]`);
            const box = this.box(card, key);
            const toggle = box.closest('label');
            const sourceElement = source && source.querySelector(`[data-key="${key}"]`);
            const available = Boolean(source) && this.visible(element) && this.visible(sourceElement);

            // Veza se raskida samo kad izvor nestane; dok je polje privremeno skriveno
            // (npr. promenjen event gore uz povezan anchor) štikla ostaje, samo se ne vidi.
            toggle.hidden = !available;
            if (!source) box.checked = false;
            box._sourceCard = source;
            toggle.querySelector('span').textContent =
              source ? ` Povezano sa akcijom #${cards.indexOf(source) + 1}` : '';
            element.disabled = box.checked;
            element.closest('.field').classList.toggle('linked', box.checked);

            this.syncVariable(card, key, box.checked ? source : null, cards);

            if (available && box.checked && element.value !== sourceElement.value) {
              element.value = sourceElement.value;
              element.dispatchEvent(new Event('change'));
            }
          });
        });
      });
    } finally {
      this.syncing = false;
    }
    window.RoleBuilder.Summary.update();
  },

  // CMP-10: povezano polje nasleđuje štiklu "promenljivo u simple modu" od izvora
  // (zaključana je); ne postaje poseban parametar jer ga komponenta menja lančano.
  syncVariable(card, key, source, cards) {
    const variable = card.querySelector(`.variableField[data-field="${key}"]`);
    if (!variable) return;
    const toggle = variable.closest('label');
    const text = toggle.lastChild;
    if (source) {
      const sourceVariable = source.querySelector(`.variableField[data-field="${key}"]`);
      variable.checked = Boolean(sourceVariable && sourceVariable.checked);
      variable.disabled = true;
      variable._inherited = true;
      text.textContent = ` promenljivo u simple modu (nasleđeno od akcije #${cards.indexOf(source) + 1})`;
    } else if (variable._inherited) {
      variable.checked = false;
      variable.disabled = false;
      variable._inherited = false;
      text.textContent = ' promenljivo u simple modu';
    }
    toggle.classList.toggle('disabled', variable.disabled);
  },

  // EXP-05: { polje: redni broj izvorne akcije } za povezana vidljiva polja.
  read(card) {
    const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
    const result = {};
    card.querySelectorAll('.linkField:checked').forEach(box => {
      if (box.closest('label').hidden || !box._sourceCard) return;
      result[box.dataset.link] = cards.indexOf(box._sourceCard) + 1;
    });
    return result;
  },

  // IMP-13: povezuje polje uvezene akcije sa akcijom #sourceNumber; baca grešku ako forma
  // tu vezu ne bi ponudila ili ako se vrednosti ne poklapaju.
  link(card, key, sourceNumber) {
    const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
    const index = cards.indexOf(card);
    const sourceCard = cards[sourceNumber - 1];
    const groupIndex = this.groups.findIndex(group => group.fields.includes(key));
    const group = this.groups[groupIndex];
    const fail = reason => { throw new Error(`Akcija ${index + 1}: polje ${key} ne može da se poveže sa akcijom #${sourceNumber} (${reason}).`); };

    if (!group) fail('polje se ne povezuje');
    if (!sourceCard || sourceNumber - 1 >= index) fail('izvor mora biti akcija iznad');
    const key1 = group.key(card);
    if (key1 === null || group.key(sourceCard) !== key1) fail('akcije ne otvaraju ista polja');
    const element = card.querySelector(`[data-key="${key}"]`);
    const sourceElement = sourceCard.querySelector(`[data-key="${key}"]`);
    if (!this.visible(element) || !this.visible(sourceElement)) fail('polje nije prikazano');
    if (element.value !== sourceElement.value) fail(`vrednosti se razlikuju: „${element.value}" i „${sourceElement.value}"`);

    // Sva povezana polja jedne grupe imaju isti izvor.
    const other = group.fields.find(field => this.box(card, field).checked);
    if (other && card._linkSources[groupIndex] !== sourceCard) fail(`polje ${other} je povezano sa drugom akcijom`);

    card._linkSources[groupIndex] = sourceCard;
    this.box(card, key).checked = true;
    this.sync();
    if (this.box(card, key)._sourceCard !== sourceCard) fail('forma bi ponudila drugu akciju');
  }
};
