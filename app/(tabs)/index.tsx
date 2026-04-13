import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Rive, { Fit, type RNRiveError } from 'rive-react-native';

import { MicLevelBadge } from '@/components/repeater/mic-level-badge';
import { ThemedText } from '@/components/themed-text';
import { useRepeaterAudio } from '@/hooks/use-repeater-audio';

export default function RepeaterScreen() {
  const { state, meterDb, errorMessage, riveRef, onRiveError } = useRepeaterAudio();

  const riveSource = useMemo(() => require('@/assets/rive/wave-hear-and-talk.riv'), []);

  const statusText =
    state === 'listening' ? 'Listening…' : state === 'playing' ? 'Playing back…' : 'Say something…';

  const showMicBadge = state === 'say' || state === 'listening';

  return (
    <View style={styles.container}>
      <View style={styles.characterWrap}>
        <MicLevelBadge visible={showMicBadge} meterDb={meterDb} />
        <Rive
          ref={(r) => {
            riveRef.current = r;
          }}
          source={riveSource}
          autoplay
          fit={Fit.Contain}
          style={styles.rive}
          onError={(err: RNRiveError) => {
            onRiveError(`Rive: ${err.type}: ${err.message}`);
          }}
        />
      </View>

      <View style={styles.statusWrap}>
        <ThemedText type="subtitle">{statusText}</ThemedText>
        {!!errorMessage && <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  characterWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rive: {
    width: '100%',
    height: '100%',
    maxHeight: 460,
  },
  statusWrap: {
    gap: 8,
    paddingTop: 12,
  },
  errorText: {
    opacity: 0.8,
  },
});
