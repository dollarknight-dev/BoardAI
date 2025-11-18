import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

const DEFAULT_MODEL = 'eleven_flash_v2_5';
const VOICE_SETTINGS = {
  stability: 0.75,
  similarity_boost: 0.85,
};

export async function generateAndPlaySpeech(
  text: string,
  voiceId: string,
  apiKey: string,
  audioContext: AudioContext,
  isMuted: boolean
): Promise<void> {
  if (!text?.trim() || !voiceId || !apiKey || !audioContext) {
    return;
  }

  try {
    const elevenlabs = new ElevenLabsClient({ apiKey });

    const audioBlob = await elevenlabs.textToSpeech.convert(voiceId, {
      text: text,
      modelId: DEFAULT_MODEL,
      voiceSettings: VOICE_SETTINGS,
    });

    const arrayBuffer = await audioBlob.arrayBuffer();

    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;

    const gainNode = audioContext.createGain();
    gainNode.gain.setValueAtTime(isMuted ? 0 : 1, audioContext.currentTime);

    source.connect(gainNode);
    gainNode.connect(audioContext.destination);

    source.start();
  } catch (error) {
    console.error('Error with ElevenLabs API:', error);
  }
}
