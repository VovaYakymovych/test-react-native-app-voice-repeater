import type { RiveRef } from 'rive-react-native';

const STATE_MACHINE = 'State Machine 1';

export function setRepeaterRiveMode(ref: RiveRef | null, next: 'idle' | 'listening' | 'playing') {
  try {
    ref?.setInputState(STATE_MACHINE, 'listening', next === 'listening');
    ref?.setInputState(STATE_MACHINE, 'talking', next === 'playing');
    ref?.setInputState(STATE_MACHINE, 'idle', next === 'idle');
  } catch {
    // no-op
  }
}
