import type {
  ActionDef,
  GameSet,
  NightResolution,
  Player,
  ResolutionEvent,
  SubmittedAction,
} from "../types/game";

type Intent = {
  submitter: Player;
  action: ActionDef;
  targets: Player[];
  redirectedFrom?: string[];
};

function clonePlayers(players: Player[]): Player[] {
  return players.map((p) => ({ ...p }));
}

function byId(players: Player[], id: string): Player | undefined {
  return players.find((p) => p.id === id);
}

function fillMessage(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? `{${key}}`);
}

/**
 * Night / phase resolution engine (demo).
 * Mimics Town of Salem style: collect intents → apply blocks → compare
 * attack vs defense → produce deaths, info, silence, public/private logs.
 */
export function resolveNight(
  set: GameSet,
  players: Player[],
  submissions: SubmittedAction[],
): NightResolution {
  const updated = clonePlayers(players);
  const events: ResolutionEvent[] = [];
  const privateMessages: { playerId: string; text: string }[] = [];
  const publicSummary: string[] = [];

  // Reset one-phase status flags
  for (const p of updated) {
    if (p.alive) {
      p.silenced = false;
      p.blocked = false;
    }
  }

  const actionMap = new Map(set.actions.map((a) => [a.id, a]));
  const roleMap = new Map(set.roles.map((r) => [r.id, r]));
  const teamMap = new Map(set.teams.map((t) => [t.id, t]));

  let intents: Intent[] = [];

  for (const sub of submissions) {
    const submitter = byId(updated, sub.playerId);
    const action = actionMap.get(sub.actionId);
    if (!submitter?.alive || !action) continue;
    if (submitter.blocked) continue;

    const targets = sub.targetIds
      .map((id) => byId(updated, id))
      .filter((t): t is Player => Boolean(t));

    intents.push({ submitter, action, targets });
  }

  // 1) Redirects first (higher priority redirects win)
  const redirects = intents
    .filter((i) => i.action.kinds.includes("redirect"))
    .sort((a, b) => b.action.priority - a.action.priority);

  for (const redir of redirects) {
    const from = redir.targets[0];
    const to = redir.targets[1];
    if (!from || !to) continue;

    intents = intents.map((intent) => {
      if (intent.submitter.id !== from.id) return intent;
      return {
        ...intent,
        targets: intent.targets.map(() => to),
        redirectedFrom: intent.targets.map((t) => t.id),
      };
    });

    events.push({
      type: "info",
      actorId: redir.submitter.id,
      targetId: from.id,
      message: `${redir.submitter.name} preusmerava akciju igrača ${from.name} na ${to.name}.`,
      private: true,
    });
  }

  // 2) Blocks
  const blocks = intents
    .filter((i) => i.action.kinds.includes("block"))
    .sort((a, b) => b.action.priority - a.action.priority);

  const blockedActorIds = new Set<string>();
  for (const block of blocks) {
    if (blockedActorIds.has(block.submitter.id)) continue;
    for (const target of block.targets) {
      target.blocked = true;
      blockedActorIds.add(target.id);
      events.push({
        type: "blocked",
        actorId: block.submitter.id,
        targetId: target.id,
        message: fillMessage(block.action.messageTemplate, {
          actor: block.submitter.name,
          target: target.name,
          role: roleMap.get(block.submitter.roleId)?.name ?? "",
        }),
        private: true,
      });
      privateMessages.push({
        playerId: target.id,
        text: "Sprečen/a si — tvoja noćna akcija nije uspela.",
      });
    }
  }

  intents = intents.filter((i) => !blockedActorIds.has(i.submitter.id));

  // 3) Defense buffs
  const defenses = intents
    .filter(
      (i) =>
        i.action.kinds.includes("defense") ||
        i.action.kinds.includes("attribute_buff"),
    )
    .sort((a, b) => b.action.priority - a.action.priority);

  for (const def of defenses) {
    const power = def.action.defensePower ?? 1;
    for (const target of def.targets) {
      target.defense = Math.max(target.defense, power);
      events.push({
        type: "protected",
        actorId: def.submitter.id,
        targetId: target.id,
        message: fillMessage(def.action.messageTemplate, {
          actor: def.submitter.name,
          target: target.name,
          role: roleMap.get(def.submitter.roleId)?.name ?? "",
        }),
        private: true,
      });
      if (target.id !== def.submitter.id) {
        privateMessages.push({
          playerId: target.id,
          text: "Nešto te je štitilo ove noći.",
        });
      }
    }
  }

  // 4) Attacks — compare attackPower vs target.defense
  const attacks = intents
    .filter((i) => i.action.isAttack || i.action.kinds.includes("attack"))
    .sort((a, b) => b.action.priority - a.action.priority);

  for (const atk of attacks) {
    const power = atk.action.attackPower ?? 1;
    for (const target of atk.targets) {
      if (!target.alive) continue;

      if (power <= target.defense) {
        events.push({
          type: "protected",
          actorId: atk.submitter.id,
          targetId: target.id,
          message: `Napad na ${target.name} je odbijen (napad ${power} ≤ odbrana ${target.defense}).`,
          private: true,
        });
        privateMessages.push({
          playerId: atk.submitter.id,
          text: `Tvoj napad na ${target.name} nije prošao.`,
        });
        continue;
      }

      target.alive = false;
      target.placeId = "graveyard";
      target.silenced = true;
      target.blocked = true;

      const killMsg = fillMessage(atk.action.messageTemplate, {
        actor: atk.submitter.name,
        target: target.name,
        role: roleMap.get(atk.submitter.roleId)?.name ?? "",
      });

      events.push({
        type: "killed",
        actorId: atk.submitter.id,
        targetId: target.id,
        message: killMsg,
        private: false,
      });

      const roleName = roleMap.get(target.roleId)?.name ?? "?";
      if (set.publicInfo.revealRoleOnDeath) {
        publicSummary.push(`${target.name} je mrtav/a. Uloga: ${roleName}.`);
      } else {
        publicSummary.push(`${target.name} je mrtav/a.`);
      }

      privateMessages.push({
        playerId: target.id,
        text: "Ubijen/a si. Ideš na groblje.",
      });

      // Custom kill combo: silence + block are permanent via death state
      if (atk.action.kinds.includes("silence")) {
        events.push({
          type: "silenced",
          targetId: target.id,
          message: `${target.name} je zauvek ućutkan/a.`,
          private: true,
        });
      }
      if (atk.action.kinds.includes("move_place")) {
        events.push({
          type: "moved",
          targetId: target.id,
          message: `${target.name} je premesten/a na groblje.`,
          private: true,
        });
      }
    }
  }

  // 5) Silence (non-lethal)
  const silences = intents.filter(
    (i) =>
      i.action.kinds.includes("silence") &&
      !i.action.isAttack &&
      !i.action.kinds.includes("attack"),
  );

  for (const sil of silences) {
    if (blockedActorIds.has(sil.submitter.id)) continue;
    for (const target of sil.targets) {
      if (!target.alive) continue;
      target.silenced = true;
      events.push({
        type: "silenced",
        actorId: sil.submitter.id,
        targetId: target.id,
        message: fillMessage(sil.action.messageTemplate, {
          actor: sil.submitter.name,
          target: target.name,
          role: roleMap.get(sil.submitter.roleId)?.name ?? "",
        }),
        private: true,
      });
      privateMessages.push({
        playerId: target.id,
        text: "Ućutkan/a si — ne možeš da pričaš sledećeg dana.",
      });
    }
  }

  // 6) Investigate
  const investigates = intents.filter((i) =>
    i.action.kinds.includes("investigate"),
  );

  for (const inv of investigates) {
    if (blockedActorIds.has(inv.submitter.id)) continue;
    for (const target of inv.targets) {
      const role = roleMap.get(target.roleId);
      const team = teamMap.get(target.teamId);
      let reveal = "Nepoznato";
      if (inv.action.investigateReveals === "role") {
        reveal = role?.name ?? "?";
      } else if (inv.action.investigateReveals === "team") {
        reveal = team?.name ?? "?";
      } else {
        reveal = `${role?.name ?? "?"} (${team?.name ?? "?"})`;
      }

      const text = fillMessage(inv.action.messageTemplate, {
        actor: inv.submitter.name,
        target: target.name,
        reveal,
        role: roleMap.get(inv.submitter.roleId)?.name ?? "",
      });

      events.push({
        type: "investigated",
        actorId: inv.submitter.id,
        targetId: target.id,
        message: text,
        private: true,
      });
      privateMessages.push({ playerId: inv.submitter.id, text });
    }
  }

  if (publicSummary.length === 0) {
    publicSummary.push("Niko nije umro ove noći.");
  }

  // Decay temporary defense granted this night for demo simplicity
  for (const p of updated) {
    if (p.alive && p.defense > 0) {
      const role = roleMap.get(p.roleId);
      const hasPassiveDefense = role?.actionIds.some((id) => {
        const a = actionMap.get(id);
        return a?.activation === "passive" && (a.defensePower ?? 0) > 0;
      });
      if (!hasPassiveDefense) p.defense = 0;
    }
  }

  return { events, publicSummary, privateMessages, updatedPlayers: updated };
}

export function checkWinConditions(
  set: GameSet,
  players: Player[],
): { finished: boolean; winners: string[]; note: string } {
  const alive = players.filter((p) => p.alive);
  const byTeam = new Map<string, number>();
  for (const p of alive) {
    byTeam.set(p.teamId, (byTeam.get(p.teamId) ?? 0) + 1);
  }

  const town = byTeam.get("town") ?? 0;
  const evil = (byTeam.get("mafia") ?? 0) + (byTeam.get("werewolf") ?? 0);

  if (evil === 0 && town > 0) {
    return {
      finished: true,
      winners: ["town"],
      note: "Svi zlikovci su eliminisani — grad pobedil.",
    };
  }
  if (evil > 0 && evil >= town) {
    const winner =
      (byTeam.get("mafia") ?? 0) >= (byTeam.get("werewolf") ?? 0)
        ? "mafia"
        : "werewolf";
    const team = set.teams.find((t) => t.id === winner);
    return {
      finished: true,
      winners: [winner],
      note: `${team?.name ?? winner} dostiže paritet / većinu — pobeda.`,
    };
  }

  return { finished: false, winners: [], note: "Igra se nastavlja." };
}
