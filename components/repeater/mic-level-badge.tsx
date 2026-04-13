import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LOUDNESS_THRESHOLD_DB, METER_MIN_DB } from '@/lib/repeater/constants';

type MicLevelBadgeProps = {
  visible: boolean;
  meterDb: number | null;
};

export function MicLevelBadge({ visible, meterDb }: MicLevelBadgeProps) {
  if (!visible) return null;

  const meterLevel =
    typeof meterDb === 'number'
      ? Math.min(1, Math.max(0, (meterDb - METER_MIN_DB) / (0 - METER_MIN_DB)))
      : 0;

  return (
    <View style={styles.micBadge} pointerEvents="none">
      <View style={styles.micBadgeTopRow}>
        <View style={styles.micDot} />
        <ThemedText style={styles.micBadgeText}>Mic on</ThemedText>
      </View>
      <ThemedText style={styles.micBadgeSubText}>
        {meterDb === null ? 'meter: —' : `meter: ${meterDb.toFixed(1)} dB`} • thr:{' '}
        {LOUDNESS_THRESHOLD_DB.toFixed(1)} dB
      </ThemedText>
      <View style={styles.meterBar}>
        <View style={[styles.meterFill, { width: `${Math.round(meterLevel * 100)}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  micBadge: {
    position: 'absolute',
    top: 100,
    left: 0,
    zIndex: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(125, 156, 155, 0.55)',
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  micBadgeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  micDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#4ADE80',
  },
  micBadgeText: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 12,
  },
  micBadgeSubText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
  },
  meterBar: {
    width: 120,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  meterFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
});
