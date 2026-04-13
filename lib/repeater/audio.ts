import { Audio } from 'expo-av';

export async function createMeteredRecording(): Promise<Audio.Recording> {
  const rec = new Audio.Recording();
  await rec.prepareToRecordAsync({
    android: {
      extension: '.m4a',
      outputFormat: Audio.AndroidOutputFormat.MPEG_4,
      audioEncoder: Audio.AndroidAudioEncoder.AAC,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitRate: 128000,
    },
    ios: {
      extension: '.m4a',
      audioQuality: Audio.IOSAudioQuality.HIGH,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitRate: 128000,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 128000,
    },
    isMeteringEnabled: true,
  });
  rec.setProgressUpdateInterval(50);
  await rec.startAsync();
  return rec;
}

export async function setAudioModeRecording() {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: true,
    playsInSilentModeIOS: true,
    shouldDuckAndroid: true,
  });
}

export async function setAudioModePlayback() {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    shouldDuckAndroid: true,
  });
}

export function meteringLooksValid(m: number | undefined) {
  return typeof m === 'number' && m > -100 && m <= 0;
}

export async function readMetering(rec: Audio.Recording): Promise<number | null> {
  try {
    const status = await rec.getStatusAsync();
    if (!status.isRecording) return null;
    const metering = status.metering ?? undefined;
    return typeof metering === 'number' ? metering : null;
  } catch {
    return null;
  }
}

export async function stopAndUnloadRecording(rec: Audio.Recording | null) {
  if (!rec) return;
  try {
    await rec.stopAndUnloadAsync();
  } catch {
    // already stopped
  }
}
