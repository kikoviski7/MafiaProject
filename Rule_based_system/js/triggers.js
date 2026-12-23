// Logika za trigger akcije i prikaz njihovih polja.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Triggers = {
  // VIS-20: trigger eventi koji govore o meti; za njih se bira čija je to meta.
  subjectEvents: [
    'Neko poseti metu aktivne akcije',
    'Neko napadne određenu metu',
    'Meta umre',
    'Target je određeni team ili Character Type',
    'Meta ima akciju određenog tipa'
  ],

  setup(card) {
    const trigger = card.querySelector('[data-key="trigger"]');
    const triggerFields = card.querySelector('.triggerFields');
    const triggerEvent = card.querySelector('[data-key="triggerEvent"]');
    const triggerTargetFields = card.querySelectorAll('.triggerTargetFields');
    const phaseField = card.querySelector('.phaseField');
    const phaseRuleField = card.querySelector('.phaseRuleField');
    const phase = card.querySelector('[data-key="phase"]');
    const phaseRule = card.querySelector('[data-key="phaseRule"]');
    const phaseNField = card.querySelector('.phaseNField');
    const triggerActionFields = card.querySelectorAll('.triggerActionFields');
    const triggerActionType = card.querySelector('[data-key="triggerActionType"]');
    const triggerSubjectField = card.querySelector('.triggerSubjectField');
    const triggerSubject = card.querySelector('[data-key="triggerSubject"]');

    // OPT-04: tipovi akcija mete su isti kao "Tip akcije" (bez praznog izbora).
    [...card.querySelector('[data-key="type"]').options]
      .filter(option => option.value)
      .forEach(option => triggerActionType.appendChild(new Option(option.textContent, option.value)));

    function syncEvent() {
      const value = triggerEvent.value;
      if (value.startsWith('actionFinished:')) {
        const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
        card._finishedActionCard = cards[Number(value.split(':')[1]) - 1] || null;
      } else {
        card._finishedActionCard = null;
      }

      // VIS-20
      const showSubject = trigger.checked && window.RoleBuilder.Triggers.subjectEvents.includes(value);
      triggerSubjectField.hidden = !showSubject;
      if (!showSubject) { triggerSubject.value = 'self'; card._subjectActionCard = null; }

      const show = trigger.checked && triggerEvent.value === 'Target je određeni team ili Character Type';
      triggerTargetFields.forEach(field => field.hidden = !show);
      if (!show) {
        card.querySelector('[data-key="triggerTargetTeam"]').value = '';
        card.querySelector('[data-key="triggerTargetCharacterType"]').value = '';
      }

      // VIS-15
      const showActionCondition = trigger.checked && triggerEvent.value === 'Meta ima akciju određenog tipa';
      triggerActionFields.forEach(field => field.hidden = !showActionCondition);
      if (!showActionCondition) {
        card.querySelector('[data-key="triggerActionMatch"]').selectedIndex = 0;
        triggerActionType.selectedIndex = 0;
      }
      window.RoleBuilder.Summary.update();
    }

    // Referenca se pamti samo pri izboru; prenumerisanje radi updateTargetRefOptions (VAL-13).
    function syncSubject() {
      const value = triggerSubject.value;
      const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
      card._subjectActionCard = value.startsWith('targetAction:')
        ? cards[Number(value.split(':')[1]) - 1] || null
        : null;
    }

    function syncTrigger() {
      const active = trigger.checked;
      triggerFields.hidden = !active;
      phaseField.hidden = active;
      phaseRuleField.hidden = active;
      if (active) {
        phase.value = '';
        phaseRule.selectedIndex = 0;
        card.querySelector('[data-key="phaseN"]').value = '';
        phaseNField.hidden = true;
      } else {
        window.RoleBuilder.Actions.syncPhaseRule(card);
      }
      syncEvent();
      window.RoleBuilder.Summary.update();
    }

    trigger.addEventListener('change', syncTrigger);
    triggerEvent.addEventListener('change', syncEvent);
    triggerSubject.addEventListener('change', syncSubject);
    syncTrigger();
  }
};
