// Generisanje zivog pregleda unetih podataka.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Summary = {
  update() {
    const RB = window.RoleBuilder;
    const form = RB.form;
    const actions = [...RB.container.querySelectorAll('.action')];
    const nonTrigger = RB.Actions.getNonTrigger();
    const summary = document.getElementById('roleSummary');
    document.getElementById('simultaneousSection').hidden = nonTrigger.length <= 1;
    document.getElementById('summaryActionCount').textContent = `${actions.length} akcija`;
    summary.innerHTML = '';

    const addSection = (heading, values) => {
      const section = document.createElement('section');
      section.className = 'summary-section';
      const h = document.createElement('h3'); h.textContent = heading; section.appendChild(h);
      const list = document.createElement('ul'); list.className = 'summary-list';
      values.forEach(([label, value]) => {
        if (value === undefined || value === null || value === '') return;
        const li = document.createElement('li');
        li.textContent = `${label}: ${value === true ? 'Da' : value === false ? 'Ne' : value}`;
        list.appendChild(li);
      });
      if (!list.children.length) {
        const p = document.createElement('p'); p.className = 'summary-empty'; p.textContent = 'Nije definisano.'; section.appendChild(p);
      } else section.appendChild(list);
      summary.appendChild(section);
    };

    addSection('Osnovne informacije', [
      ['Ime uloge', document.getElementById('roleName').value], ['Tim', RB.roleTeam.value],
      ['Character Type', RB.roleCharacterType.value], ['Uslovi pobede', document.getElementById('winCondition').value]
    ]);

    if (nonTrigger.length > 1) {
      const choice = form.querySelector('[name="simultaneous"]:checked')?.value || 'no';
      const labels = { no: 'Ne', yes: 'Da, sve akcije', conditional: 'Samo ako pravila kombinovanja dozvoljavaju' };
      addSection('Istovremeno korišćenje akcija', [['Više akcija istovremeno', labels[choice]]]);
    }

    const actionSection = document.createElement('section');
    actionSection.className = 'summary-section';
    const title = document.createElement('h3'); title.textContent = `Akcije (${actions.length})`; actionSection.appendChild(title);
    if (!actions.length) {
      const empty = document.createElement('p'); empty.className = 'summary-empty'; empty.textContent = 'Nema dodatih akcija.'; actionSection.appendChild(empty);
    }
    actions.forEach((card, index) => {
      const a = RB.Actions.read(card);
      const box = document.createElement('div'); box.className = 'summary-card';
      const strong = document.createElement('strong'); strong.textContent = `Akcija ${index + 1}: ${a.type || 'Tip nije izabran'}`; box.appendChild(strong);
      const list = document.createElement('ul'); list.className = 'summary-list';
      const entries = [
        ['Trigger', a.trigger], ['Trigger event', a.triggerEvent && a.triggerEvent.startsWith('actionFinished:') ? `Kada se završila akcija #${a.triggerEvent.split(':')[1]}` : a.triggerEvent], 
        ['Trigger se odnosi na', a.triggerSubject && `Metu iz akcije #${a.triggerSubject.split(':')[1]}`],
        ['Team targeta', a.triggerTargetTeam],
        ['Character Type targeta', a.triggerTargetCharacterType],
        ['Uslov nad akcijama mete', a.triggerActionMatch && `${a.triggerActionMatch} „${a.triggerActionType}"`], ['Faza korišćenja', a.phase], ['Pravilo faze', a.phaseRule],
        ['Broj faza (N)', a.phaseN], ['Broj korišćenja', a.uses], ['Maksimalan broj korišćenja', a.usesCount],
        ['Trajanje efekta akcije', a.effectDuration === 'Više faza'
          ? `${a.effectDurationPhases} faza` : a.effectDuration], ['Novi tim uloge', a.changeTeam],
        ['Nova uloga mete', a.changeRole && ({ owner: 'Uloga vlasnika akcije', named: a.changeRoleName || 'Određena uloga', narrator: 'Narator određuje' }[a.changeRole]
          || `Uloga mete iz akcije #${a.changeRole.split(':')[1]}`)], ['Tip biranja mete', a.targetType],
        ['Broj meta', a.targetCount], ['Ko bira', a.chooser], ['Koga može da odabere', a.targetWho],
        ['Izuzeci', a.targetExceptions && a.targetExceptions
          .map(value => RB.Targets.exceptionLabels[value] || `Meta iz akcije #${value.split(':')[1]}`).join(', ')],
        ['Izuzeti team', a.exceptTeam], ['Izuzeti Character Type', a.exceptCharacterType],
        ['Izuzeti susedi', a.exceptNeighborRange && [
          a.exceptNeighborDirection || 'isti pravac kao biranje',
          `udaljenost ${a.exceptNeighborDistance || '?'}`, a.exceptNeighborRange,
          a.exceptNeighborAliveOnly && 'samo preko živih'
        ].filter(Boolean).join(', ')],
        ['Tip akcije', a.actionMode === 'passive' ? 'Pasivna' : 'Aktivna'],
        ['Team / Character Type ograničenje', a.targetRestriction], ['Pravac biranja suseda', a.direction],
        ['Udaljenost', a.distance], ['Koga na toj udaljenosti', a.neighborRange],
        ['Udaljenost samo preko živih', a.neighborAliveOnly], ['Limit ponavljanja iste mete', a.repeatLimit],
        ['Broj narednih zabrana', a.repeatCooldown],
        ['Povezana polja', a.linkedFields && Object.entries(a.linkedFields)
          .map(([key, number]) => `${key} ← #${number}`).join(', ')]
      ];
      if (a.targetType && a.targetType.startsWith('targetAction:')) {
        entries.push(['Target akcije', `#${a.targetType.replace('targetAction:', '')}`]);
      }
      if (a.type === 'Dobijanje informacije') entries.push(
        ['Vrsta informacije', a.infoType], ['Povratna vrednost', a.returnType && RB.Actions.describeReturn(a)],
        ['Informacija može biti korumpirana', a.corrupted], ['Način korumpiranja', a.corruptionMethod], ['Lažna informacija', a.falseInfo]
      );
      entries.forEach(([label, value]) => {
        if (value === undefined || value === null || value === '') return;
        const li = document.createElement('li'); li.textContent = `${label}: ${value === true ? 'Da' : value === false ? 'Ne' : value}`; list.appendChild(li);
      });
      box.appendChild(list); actionSection.appendChild(box);
    });
    summary.appendChild(actionSection);
  }
};
