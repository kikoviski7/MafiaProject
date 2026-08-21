/** Core types from the Social Deduction Calculator & Game Maker spec */

export type PhaseId = "night" | "discussion" | "voting" | "day";

export type ActionKind =
  | "attack"
  | "defense"
  | "silence"
  | "block"
  | "investigate"
  | "redirect"
  | "transport"
  | "control"
  | "disguise"
  | "role_change"
  | "mark"
  | "skip_phase"
  | "move_place"
  | "attribute_buff";

export type EffectDuration = "one_phase" | "multi_phase" | "permanent";
export type ActionActivation = "active" | "passive" | "trigger";
export type UseLimit = "once" | "limited" | "unlimited";

export type TargetRule = {
  canTargetSelf: boolean;
  canTargetAllies: boolean;
  maxTargets: number;
  sameTargetCooldown?: number;
};

export type ActionDef = {
  id: string;
  name: string;
  kinds: ActionKind[];
  /** Higher = resolves earlier. Attacks compare vs defense on target/visitor. */
  priority: number;
  isAttack: boolean;
  attackPower?: number;
  defensePower?: number;
  duration: EffectDuration;
  activation: ActionActivation;
  uses: UseLimit;
  maxUses?: number;
  phases: PhaseId[];
  messageTemplate: string;
  /** What investigate reveals */
  investigateReveals?: "team" | "role" | "visit";
};

export type TeamDef = {
  id: string;
  name: string;
  winCondition: string;
  allowsDraw: boolean;
};

export type RoleDef = {
  id: string;
  name: string;
  teamId: string;
  category: string;
  actionIds: string[];
  targeting: TargetRule;
  winCondition?: string;
  narratorPrompt: string;
  description: string;
};

export type PhaseDef = {
  id: PhaseId;
  name: string;
  order: number;
  durationMinutes?: number;
  turnBased: boolean;
  onStart?: string;
  onEnd?: string;
  activities: string[];
};

export type PlaceDef = {
  id: string;
  name: string;
  playable: boolean;
};

export type GameSet = {
  id: string;
  name: string;
  version: string;
  description: string;
  narratorCount: number;
  roleAssignment: "pre_game" | "during_game";
  uniqueRoles: boolean;
  teams: TeamDef[];
  phases: PhaseDef[];
  roles: RoleDef[];
  actions: ActionDef[];
  places: PlaceDef[];
  publicInfo: {
    revealRoleOnDeath: boolean;
    roleListPublic: boolean;
  };
  currency?: string;
  inspiredBy: string[];
};

export type Player = {
  id: string;
  name: string;
  seat: number;
  roleId: string;
  teamId: string;
  alive: boolean;
  placeId: string;
  defense: number;
  silenced: boolean;
  blocked: boolean;
};

export type SubmittedAction = {
  playerId: string;
  actionId: string;
  targetIds: string[];
};

export type ResolutionEvent = {
  type:
    | "blocked"
    | "protected"
    | "killed"
    | "silenced"
    | "investigated"
    | "info"
    | "moved";
  actorId?: string;
  targetId?: string;
  message: string;
  private: boolean;
};

export type NightResolution = {
  events: ResolutionEvent[];
  publicSummary: string[];
  privateMessages: { playerId: string; text: string }[];
  updatedPlayers: Player[];
};
