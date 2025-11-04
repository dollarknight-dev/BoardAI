import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';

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
      model_id: 'eleven_multilingual_v2',
    });

    const arrayBuffer = await audioBlob.arrayBuffer();

    // Resume AudioContext if it's suspended (e.g., due to browser policy)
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
    // Potentially show a user-facing error here
  }
}
