import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Audio } from 'expo-av';
import type { RiveRef } from 'rive-react-native';

import {
  LOUDNESS_THRESHOLD_DB,
  METER_POLL_MS,
  PLAYBACK_RATE,
  PRE_ROLL_MS,
  SILENCE_STOP_MS,
  type RepeaterScreenState,
} from '@/lib/repeater/constants';
import {
  createMeteredRecording,
  readMetering,
  meteringLooksValid,
  setAudioModePlayback,
  setAudioModeRecording,
  stopAndUnloadRecording,
} from '@/lib/repeater/audio';
import { computePlaybackClipEnd } from '@/lib/repeater/clip';
import { setRepeaterRiveMode } from '@/lib/repeater/rive';

export type UseRepeaterAudioResult = {
  state: RepeaterScreenState;
  meterDb: number | null;
  errorMessage: string | null;
  riveRef: MutableRefObject<RiveRef | null>;
  onRiveError: (message: string) => void;
};

export function useRepeaterAudio(): UseRepeaterAudioResult {
  const [state, setState] = useState<RepeaterScreenState>('say');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [meterDb, setMeterDb] = useState<number | null>(null);

  const riveRef = useRef<RiveRef | null>(null);
  const monitoringRecRef = useRef<Audio.Recording | null>(null);
  const voiceRecRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const transitionLockRef = useRef(false);
  const lastLoudAtRef = useRef<number | null>(null);
  const clipStartMsRef = useRef(0);
  const clipEndMsRef = useRef<number | null>(null);
  const playbackDoneRef = useRef(false);
  const startVoiceRecordingRef = useRef<() => Promise<void>>(async () => {});

  const setRiveVisualMode = useCallback((next: 'idle' | 'listening' | 'playing') => {
    setRepeaterRiveMode(riveRef.current, next);
  }, []);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    pollTimerRef.current = null;
  }, []);

  const scheduleMonitoringPoll = useCallback(() => {
    stopPolling();
    pollTimerRef.current = setInterval(() => {
      void (async () => {
        const active = monitoringRecRef.current;
        if (!active) return;
        const m = await readMetering(active);
        setMeterDb(m);
        if (!meteringLooksValid(m ?? undefined)) return;
        if ((m as number) > LOUDNESS_THRESHOLD_DB) {
          void startVoiceRecordingRef.current();
        }
      })();
    }, METER_POLL_MS);
  }, [stopPolling]);

  const stopAndUnloadSound = useCallback(async () => {
    const s = soundRef.current;
    soundRef.current = null;
    if (!s) return;
    try {
      await s.stopAsync();
    } finally {
      await s.unloadAsync();
    }
  }, []);

  const startVoiceRecording = useCallback(async () => {
    if (transitionLockRef.current) return;
    transitionLockRef.current = true;
    stopPolling();

    const mon = monitoringRecRef.current;
    if (!mon) {
      transitionLockRef.current = false;
      return;
    }
    monitoringRecRef.current = null;
    voiceRecRef.current = mon;

    try {
      const st = await mon.getStatusAsync();
      const d = st.isRecording && typeof st.durationMillis === 'number' ? st.durationMillis : 0;
      clipStartMsRef.current = Math.max(0, d - PRE_ROLL_MS);
    } catch {
      clipStartMsRef.current = 0;
    }

    setState('listening');
    setRiveVisualMode('listening');
    lastLoudAtRef.current = Date.now();

    pollTimerRef.current = setInterval(() => {
      void (async () => {
        const active = voiceRecRef.current;
        if (!active) return;
        const m = await readMetering(active);
        setMeterDb(m);
        if (!meteringLooksValid(m ?? undefined)) return;

        const now = Date.now();
        const isLoud = (m as number) > LOUDNESS_THRESHOLD_DB;
        if (isLoud) {
          lastLoudAtRef.current = now;
          return;
        }
        const lastLoud = lastLoudAtRef.current ?? now;
        if (now - lastLoud >= SILENCE_STOP_MS) {
          void stopVoiceAndPlayRef.current();
        }
      })();
    }, METER_POLL_MS);

    transitionLockRef.current = false;
  }, [setRiveVisualMode, stopPolling]);

  const stopVoiceAndPlayRef = useRef<() => Promise<void>>(async () => {});

  const finishPlaybackCycle = useCallback(async () => {
    playbackDoneRef.current = false;
    clipEndMsRef.current = null;
    await stopAndUnloadSound();
    await setAudioModeRecording();

    const rec = await createMeteredRecording();
    monitoringRecRef.current = rec;
    scheduleMonitoringPoll();

    setState('say');
    setRiveVisualMode('idle');
  }, [scheduleMonitoringPoll, setRiveVisualMode, stopAndUnloadSound]);

  const stopVoiceAndPlay = useCallback(async () => {
    if (transitionLockRef.current) return;
    transitionLockRef.current = true;
    stopPolling();

    const rec = voiceRecRef.current;
    voiceRecRef.current = null;
    if (!rec) {
      transitionLockRef.current = false;
      return;
    }

    const lastLoudWall = lastLoudAtRef.current;

    let totalMs = 0;
    try {
      const st = await rec.getStatusAsync();
      if (st.isRecording && typeof st.durationMillis === 'number') totalMs = st.durationMillis;
    } catch {
      totalMs = 0;
    }

    const startMs = clipStartMsRef.current;
    const { clipEndMs } = computePlaybackClipEnd(totalMs, startMs, lastLoudWall);
    clipEndMsRef.current = clipEndMs;

    setState('playing');
    setRiveVisualMode('playing');
    lastLoudAtRef.current = null;

    const uriBeforeStop = rec.getURI();
    await stopAndUnloadRecording(rec);
    const uri = rec.getURI() ?? uriBeforeStop;
    if (!uri) {
      setErrorMessage('Recording URI is missing.');
      transitionLockRef.current = false;
      return;
    }

    await setAudioModePlayback();
    await stopAndUnloadSound();
    playbackDoneRef.current = false;

    const { sound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: false, volume: 1.0 },
      (status) => {
        if (!status.isLoaded || playbackDoneRef.current) return;
        const end = clipEndMsRef.current;
        if (end != null && typeof status.positionMillis === 'number' && status.positionMillis >= end - 25) {
          playbackDoneRef.current = true;
          void (async () => {
            try {
              await sound.stopAsync();
            } catch {
              // ignore
            }
            await finishPlaybackCycle();
          })();
          return;
        }
        if (status.didJustFinish) {
          playbackDoneRef.current = true;
          void finishPlaybackCycle();
        }
      }
    );
    soundRef.current = sound;
    await sound.setRateAsync(PLAYBACK_RATE, false);
    try {
      await sound.setPositionAsync(startMs);
    } catch {
      // ignore
    }
    await sound.playAsync();

    transitionLockRef.current = false;
  }, [finishPlaybackCycle, setRiveVisualMode, stopAndUnloadSound, stopPolling]);

  stopVoiceAndPlayRef.current = stopVoiceAndPlay;
  startVoiceRecordingRef.current = startVoiceRecording;

  const startMonitoring = useCallback(async () => {
    if (monitoringRecRef.current) return;
    const rec = await createMeteredRecording();
    monitoringRecRef.current = rec;
    scheduleMonitoringPoll();
  }, [scheduleMonitoringPoll]);

  const startListeningFlow = useCallback(async () => {
    setErrorMessage(null);
    setMeterDb(null);
    setState('say');
    setRiveVisualMode('idle');
    await setAudioModeRecording();
    const perm = await Audio.requestPermissionsAsync();
    if (!perm.granted) {
      setErrorMessage('Microphone permission denied. Enable it in Settings and reopen the app.');
      return;
    }
    await setAudioModeRecording();
    lastLoudAtRef.current = null;
    await startMonitoring();
    setState('say');
    setRiveVisualMode('idle');
  }, [setRiveVisualMode, startMonitoring]);

  useEffect(() => {
    void startListeningFlow().catch((e: unknown) => {
      setErrorMessage(e instanceof Error ? e.message : String(e));
    });
    return () => {
      stopPolling();
      void stopAndUnloadSound();
      void stopAndUnloadRecording(voiceRecRef.current);
      void stopAndUnloadRecording(monitoringRecRef.current);
      voiceRecRef.current = null;
      monitoringRecRef.current = null;
    };
  }, [startListeningFlow, stopAndUnloadSound, stopPolling]);

  const onRiveError = useCallback((message: string) => {
    setErrorMessage(message);
  }, []);

  stopVoiceAndPlayRef.current = stopVoiceAndPlay;
  startVoiceRecordingRef.current = startVoiceRecording;

  return {
    state,
    meterDb,
    errorMessage,
    riveRef,
    onRiveError,
  };
}
