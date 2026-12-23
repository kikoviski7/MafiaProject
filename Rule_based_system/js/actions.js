// Kreiranje, sinhronizacija i citanje akcija.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Actions = {
  setup(card) {
    const type = card.querySelector('[data-key="type"]');
    const uses = card.querySelector('[data-key="uses"]');
    const usesCountField = card.querySelector('.usesCountField');
    const phaseRule = card.querySelector('[data-key="phaseRule"]');
    const phaseNField = card.querySelector('.phaseNField');
    const informationSection = card.querySelector('.informationSection');
    const corrupted = card.querySelector('[data-key="corrupted"]');
    const corruptionFields = card.querySelectorAll('.corruptionFields');
    const infoType = card.querySelector('[data-key="infoType"]');
    const infoScopeField = card.querySelector('.infoScopeField');
    const effectDurationField = card.querySelector('.effectDurationField');
    const changeTeamField = card.querySelector('.changeTeamField');
    const changeRoleField = card.querySelector('.changeRoleField');
    const changeRole = card.querySelector('[data-key="changeRole"]');
    const changeRoleNameField = card.querySelector('.changeRoleNameField');

    function syncInfoScope() {
      infoScopeField.hidden = infoType.value !== 'Broj parova team/Character Type';
      if (infoScopeField.hidden) card.querySelector('[data-key="infoScope"]').value = '';
    }
    function syncInformation() {
      const show = type.value === 'Dobijanje informacije';
      informationSection.hidden = !show;
      if (!show) corrupted.checked = false;
      syncCorruption();
      window.RoleBuilder.Summary.update();
    }
    function syncCorruption() {
      const show = type.value === 'Dobijanje informacije' && corrupted.checked;
      corruptionFields.forEach(field => field.hidden = !show);
      if (!show) {
        card.querySelector('[data-key="corruptionMethod"]').value = 'Narator određuje';
        card.querySelector('[data-key="falseInfo"]').value = '';
      }
    }
    function syncSpecificFields() {
      effectDurationField.hidden = !type.value || type.value === 'Dobijanje informacije';
      changeTeamField.hidden = type.value !== 'Menjanje tima';
      if (effectDurationField.hidden) card.querySelector('[data-key="effectDuration"]').value = '';
      if (changeTeamField.hidden) card.querySelector('[data-key="changeTeam"]').value = '';
      // VIS-21
      changeRoleField.hidden = type.value !== 'Menjanje uloge';
      if (changeRoleField.hidden) { changeRole.value = ''; card._roleActionCard = null; }
      syncRoleName();
    }
    // Referenca se pamti samo pri izboru; prenumerisanje radi updateTargetRefOptions (VAL-14).
    function rememberRoleRef() {
      const value = changeRole.value;
      const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
      card._roleActionCard = value.startsWith('targetRole:') ? cards[Number(value.split(':')[1]) - 1] || null : null;
    }
    // VIS-22
    function syncRoleName() {
      changeRoleNameField.hidden = changeRoleField.hidden || changeRole.value !== 'named';
      if (changeRoleNameField.hidden) card.querySelector('[data-key="changeRoleName"]').value = '';
    }
    function syncUses() {
      usesCountField.hidden = uses.value !== 'Više puta';
      if (usesCountField.hidden) card.querySelector('[data-key="usesCount"]').value = '';
      window.RoleBuilder.Summary.update();
    }

    type.addEventListener('change', () => {
      syncInformation(); syncSpecificFields(); window.RoleBuilder.Summary.update();
    });
    uses.addEventListener('change', syncUses);
    changeRole.addEventListener('change', () => { rememberRoleRef(); syncRoleName(); });
    phaseRule.addEventListener('change', () => this.syncPhaseRule(card));
    corrupted.addEventListener('change', syncCorruption);
    infoType.addEventListener('change', () => { syncInfoScope(); window.RoleBuilder.Summary.update(); });
    card.querySelectorAll('[data-key]').forEach(el => {
      el.addEventListener('input', () => window.RoleBuilder.Summary.update());
      el.addEventListener('change', () => window.RoleBuilder.Summary.update());
    });

    window.RoleBuilder.Components.decorate(card);
    window.RoleBuilder.Triggers.setup(card);
    window.RoleBuilder.Links.setup(card);
    window.RoleBuilder.Targets.setup(card);
    syncInformation(); syncInfoScope(); syncSpecificFields(); syncUses();
    this.syncPhaseRule(card);
  },

  syncPhaseRule(card) {
    const trigger = card.querySelector('[data-key="trigger"]');
    const phaseRule = card.querySelector('[data-key="phaseRule"]');
    const field = card.querySelector('.phaseNField');
    const needsNumber = ['Svaka N-ta faza', 'Sve osim prvih N faza'].includes(phaseRule.value);
    field.hidden = trigger.checked || !needsNumber;
    if (field.hidden) card.querySelector('[data-key="phaseN"]').value = '';
    window.RoleBuilder.Summary.update();
  },

  read(card) {
    const result = {};
    card.querySelectorAll('[data-key]').forEach(el => {
      result[el.dataset.key] = el.type === 'checkbox' ? el.checked : el.value;
    });
    const hiddenGroups = [
      ['.informationSection', ['infoType', 'infoScope', 'corrupted', 'corruptionMethod', 'falseInfo']],
      ['.infoScopeField', ['infoScope']],
      ['.targetSelectionFields', ['targetCount', 'chooser', 'targetWho', 'targetRestriction', 'direction', 'distance', 'neighborRange', 'neighborAliveOnly',
        'exceptTeam', 'exceptCharacterType', 'exceptNeighborDirection', 'exceptNeighborDistance', 'exceptNeighborRange',
        'exceptNeighborAliveOnly',
        'repeatLimit', 'repeatCooldown']],
      ['.triggerTargetFields', ['triggerTargetTeam', 'triggerTargetCharacterType']],
      ['.triggerActionFields', ['triggerActionMatch', 'triggerActionType']],
      ['.triggerSubjectField', ['triggerSubject']],
      ['.effectDurationField', ['effectDuration']], ['.changeTeamField', ['changeTeam']],
      ['.changeRoleField', ['changeRole', 'changeRoleName']], ['.changeRoleNameField', ['changeRoleName']],
      ['.usesCountField', ['usesCount']], ['.phaseNField', ['phaseN']],
      ['.neighborFields', ['direction', 'distance', 'neighborRange', 'neighborAliveOnly']], ['.targetRestrictionField', ['targetRestriction']],
      ['.exceptTeamField', ['exceptTeam']], ['.exceptCharacterTypeField', ['exceptCharacterType']],
      ['.exceptNeighborFields', ['exceptNeighborDirection', 'exceptNeighborDistance', 'exceptNeighborRange', 'exceptNeighborAliveOnly']],
      ['.exceptNeighborDirectionField', ['exceptNeighborDirection']], ['.exceptNeighborAliveOnlyField', ['exceptNeighborAliveOnly']],
      ['.targetCountField', ['targetCount']], ['.chooserField', ['chooser']],
      ['.corruptionFields', ['corruptionMethod', 'falseInfo']]
    ];
    hiddenGroups.forEach(([selector, keys]) => {
      const section = card.querySelector(selector);
      if (section && section.hidden) keys.forEach(key => delete result[key]);
    });
    if (result.trigger) { delete result.phase; delete result.phaseRule; delete result.phaseN; }
    // EXP-04: podrazumevana meta triggera se ne izvozi.
    if (result.triggerSubject === 'self') delete result.triggerSubject;
    // EXP-05: povezana polja (VAL-12) kao { polje: broj izvorne akcije }.
    const linked = window.RoleBuilder.Links.read(card);
    if (Object.keys(linked).length) result.linkedFields = linked;

    // Izuzeci nisu jedno polje sa data-key, pa se čitaju posebno i upisuju odmah
    // posle targetWho. Izvoze se samo kad su vidljivi i nisu prazni (EXP-03).
    const exceptionsField = card.querySelector('.targetExceptionsField');
    const exceptions = window.RoleBuilder.Targets.readExceptions(card);
    if (!exceptionsField.closest('[hidden]') && exceptions.length) {
      const ordered = {};
      Object.entries(result).forEach(([key, value]) => {
        ordered[key] = value;
        if (key === 'targetWho') ordered.targetExceptions = exceptions;
      });
      return ordered;
    }
    return result;
  },

  add() {
    const { container, template } = window.RoleBuilder;
    const fragment = template.content.cloneNode(true);

    const card = fragment.querySelector('.action');

    card.querySelector('.removeAction').addEventListener('click', () => {
      card.remove();
      this.updateReferences();
      window.RoleBuilder.Summary.update();
    });

    container.appendChild(fragment);

    // Koristimo direktnu referencu na kreiranu karticu.
    this.setup(card);

    this.updateReferences();
    window.RoleBuilder.Summary.update();
  },


  updateReferences() {
    const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];

    cards.forEach((card, index) => {
      card.querySelector('.action-title strong').textContent = `Akcija ${index + 1}`;

      this.updateFinishedActionOptions(card, cards, index);
      this.updateExceptionOptions(card, cards, index);
      // OPT-07 / VAL-13
      this.updateTargetRefOptions(card, cards, index, '[data-key="triggerSubject"]', 'targetAction:',
        n => `Meta iz akcije #${n}`, '_subjectActionCard');
      // OPT-08 / VAL-14
      this.updateTargetRefOptions(card, cards, index, '[data-key="changeRole"]', 'targetRole:',
        n => `Uloga mete iz akcije #${n}`, '_roleActionCard');

      const chooser = card.querySelector('[data-key="chooser"]');
      if (!chooser) return;

      const previousValue = chooser.value;
      const referencedCard = card._targetActionCard;

      // Uklanjamo prethodno generisane reference.
      [...chooser.options].forEach(option => {
        if (option.value.startsWith('targetAction:')) {
          option.remove();
        }
      });

      // Dodajemo sve prethodne akcije koje biraju metu.
      cards.slice(0, index).forEach((previousCard, previousIndex) => {
        const previousTargetType =
          previousCard.querySelector('[data-key="targetType"]').value;

        if (previousTargetType !== 'chooses') return;

        const option = document.createElement('option');
        option.value = `targetAction:${previousIndex + 1}`;
        option.textContent = `Meta je osoba iz akcije #${previousIndex + 1}`;

        chooser.appendChild(option);
      });

      // Pokušavamo da sačuvamo postojeću referencu.
      if (previousValue.startsWith('targetAction:')) {
        const refIndex = cards.indexOf(referencedCard);

        if (
          refIndex >= 0 &&
          refIndex < index &&
          cards[refIndex].querySelector('[data-key="targetType"]').value === 'chooses'
        ) {
          chooser.value = `targetAction:${refIndex + 1}`;
        } else {
          chooser.value = 'Igrač';
          card._targetActionCard = null;
        }
      } else if (
        [...chooser.options].some(option => option.value === previousValue)
      ) {
        chooser.value = previousValue;
      } else {
        chooser.value = 'Igrač';
      }

      chooser.dispatchEvent(new Event('change'));
    });

    window.RoleBuilder.Links.sync();
  },


  // Opcije "... iz akcije #n" za svaku prethodnu akciju koja bira metu (OPT-07, OPT-08).
  // Izabrana opcija prati svoju akciju kroz brisanje i pomeranje (card[refProp]);
  // ako akcija više ne postoji ili ne bira metu, polje se vraća na prvu opciju.
  updateTargetRefOptions(card, cards, index, selector, prefix, label, refProp) {
    const select = card.querySelector(selector);
    const previousValue = select.value;
    const referencedCard = card[refProp];

    [...select.options].forEach(option => {
      if (option.value.startsWith(prefix)) option.remove();
    });

    cards.slice(0, index).forEach((previousCard, previousIndex) => {
      if (previousCard.querySelector('[data-key="targetType"]').value !== 'chooses') return;
      select.appendChild(new Option(label(previousIndex + 1), `${prefix}${previousIndex + 1}`));
    });

    if (previousValue.startsWith(prefix)) {
      const refIndex = cards.indexOf(referencedCard);
      const option = `${prefix}${refIndex + 1}`;
      if (refIndex >= 0 && [...select.options].some(o => o.value === option)) select.value = option;
      else select.selectedIndex = 0;
    } else {
      select.value = previousValue;
    }

    select.dispatchEvent(new Event('change'));
  },


  // Trigger event "Kada se završila akcija #n": po jedna opcija za svaku
  // prethodnu akciju (akcija ne može da referencira sebe ni naredne akcije).
  updateFinishedActionOptions(card, cards, index) {
    const triggerEvent = card.querySelector('[data-key="triggerEvent"]');
    if (!triggerEvent) return;

    const previousValue = triggerEvent.value;
    const referencedCard = card._finishedActionCard;

    [...triggerEvent.options].forEach(option => {
      if (option.value.startsWith('actionFinished:')) option.remove();
    });

    cards.slice(0, index).forEach((_, previousIndex) => {
      const option = document.createElement('option');
      option.value = `actionFinished:${previousIndex + 1}`;
      option.textContent = `Kada se završila akcija #${previousIndex + 1}`;
      triggerEvent.appendChild(option);
    });

    if (previousValue.startsWith('actionFinished:')) {
      // Prati referenciranu karticu i kada se akcije prenumerišu.
      const refIndex = cards.indexOf(referencedCard);

      if (refIndex >= 0 && refIndex < index) {
        triggerEvent.value = `actionFinished:${refIndex + 1}`;
      } else {
        triggerEvent.selectedIndex = 0;
      }
    } else {
      triggerEvent.value = previousValue;
    }

    triggerEvent.dispatchEvent(new Event('change'));
  },


  // OPT-05 / VAL-06: izuzetak "Meta iz akcije #n" za svaku prethodnu akciju koja bira metu.
  // Štiklirani izuzetak prati svoju akciju kroz brisanje i pomeranje (box._refCard).
  updateExceptionOptions(card, cards, index) {
    const list = card.querySelector('.targetExceptions');
    const checkedCards = new Set(
      [...list.querySelectorAll('.targetException[data-ref]:checked')].map(box => box._refCard)
    );

    list.querySelectorAll('.targetException[data-ref]').forEach(box => box.closest('label').remove());

    cards.slice(0, index).forEach((previousCard, previousIndex) => {
      if (previousCard.querySelector('[data-key="targetType"]').value !== 'chooses') return;

      const label = document.createElement('label');
      label.className = 'check';
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'targetException';
      box.dataset.ref = '';
      box.value = `targetAction:${previousIndex + 1}`;
      box._refCard = previousCard;
      box.checked = checkedCards.has(previousCard);
      label.append(box, ` Meta iz akcije #${previousIndex + 1}`);
      list.appendChild(label);
    });
  },


  getNonTrigger() {
    return [...window.RoleBuilder.container.querySelectorAll('.action')]
      .filter(card => !card.querySelector('[data-key="trigger"]').checked);
  }
};
