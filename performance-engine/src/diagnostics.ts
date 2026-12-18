// Every rejection names where it happened and how to fix it. Nothing is dropped silently.

export type Code =
  | 'E_VERSION' | 'E_UNKNOWN_FIELD' | 'E_TYPE' | 'E_NONFINITE' | 'E_ID' | 'E_DUPLICATE_ID'
  | 'E_START' | 'E_UNKNOWN_REF' | 'E_CYCLE' | 'E_SPAN' | 'E_OUT_OF_SHOT' | 'E_ACTOR'
  | 'E_ACTION' | 'E_TARGET' | 'E_EMOTION' | 'E_RANGE' | 'E_UNKNOWN_CHANNEL' | 'E_UNSUPPORTED'
  | 'E_TRANSITION_TOO_LONG' | 'E_OVERRIDE_CONFLICT' | 'E_PROP' | 'E_NOT_OWNER' | 'E_COMPETING_OWNER'
  | 'E_SPEECH_OVERLAP' | 'E_PASS_CYCLE' | 'E_ATTENTION_CONFLICT' | 'W_EVENT_HIDDEN' | 'W_SATURATED' | 'E_REACH' | 'W_REACH' | 'W_REACH_UNLEARNED' | 'E_FOOT_SLIDE' | 'W_FOOT_SLIDE' | 'W_HANDOFF_POINT' | 'W_GAZE_LOCK' | 'E_PACKET_TIMING' | 'E_PATH_COPY' | 'W_PATH_OVERLAP';

export interface Diagnostic {
  code: Code;
  scene: string;
  actor?: string;
  event?: string;
  timeMs?: number;
  field?: string;
  message: string;
  fix?: string;
}

export const isError = (d: Diagnostic) => d.code.startsWith('E_');

export function format(d: Diagnostic) {
  const where = [d.scene, d.actor, d.event, d.timeMs !== undefined ? d.timeMs + 'ms' : undefined, d.field]
    .filter(x => x !== undefined).join(' · ');
  return `${d.code} [${where}] ${d.message}${d.fix ? ' Fix: ' + d.fix : ''}`;
}
