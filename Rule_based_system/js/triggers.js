// Logika za trigger akcije i prikaz njihovih polja.
window.RoleBuilder = window.RoleBuilder || {};
window.RoleBuilder.Triggers = {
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

    function syncEvent() {
      const value = triggerEvent.value;
      if (value.startsWith('actionFinished:')) {
        const cards = [...window.RoleBuilder.container.querySelectorAll('.action')];
        card._finishedActionCard = cards[Number(value.split(':')[1]) - 1] || null;
      } else {
        card._finishedActionCard = null;
      }

      const show = trigger.checked && triggerEvent.value === 'Target je određeni team ili kategorija';
      triggerTargetFields.forEach(field => field.hidden = !show);
      if (!show) {
        card.querySelector('[data-key="triggerTargetTeam"]').value = '';
        card.querySelector('[data-key="triggerTargetCategory"]').value = '';
      }
      window.RoleBuilder.Summary.update();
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
    syncTrigger();
  }
};
