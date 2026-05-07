import { useRef, useCallback, useEffect, useState } from 'react';

interface UseAudioPlayerProps {
  sampleRate?: number;
  enabled?: boolean;
}

interface AudioPlayerState {
  isInitialized: boolean;
  isPlaying: boolean;
  error: string | null;
}

export const useAudioPlayer = ({ 
  sampleRate = 16000, 
  enabled = true 
}: UseAudioPlayerProps = {}) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const [state, setState] = useState<AudioPlayerState>({
    isInitialized: false,
    isPlaying: false,
    error: null,
  });

  // Initialize Audio Context
  const initializeAudioContext = useCallback(async () => {
    if (!enabled) return;

    try {
      // Create AudioContext with specified sample rate
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error('Web Audio API not supported');
      }

      // Note: Some browsers require user interaction before creating AudioContext
      audioContextRef.current = new AudioContextClass({
        sampleRate,
      });

      // Resume context if suspended (required by some browsers for autoplay policy)
      if (audioContextRef.current.state === 'suspended') {
        console.log('🎵 AudioContext suspended, will resume on first playback attempt');
      }

      setState(prev => ({
        ...prev,
        isInitialized: true,
        error: null,
      }));

      console.log('🎵 Audio player initialized with sample rate:', sampleRate, 'State:', audioContextRef.current.state);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown audio initialization error';
      setState(prev => ({
        ...prev,
        isInitialized: false,
        error: errorMessage,
      }));
      console.error('Audio player initialization failed:', error);
    }
  }, [sampleRate, enabled]);

  // Play audio chunk from base64 data
  const playAudioChunk = useCallback(async (
    base64Audio: string, 
    direction: 'inbound' | 'outbound'
  ) => {
    if (!enabled || !audioContextRef.current || !state.isInitialized) {
      console.warn('Audio player not initialized or disabled', {
        enabled,
        hasAudioContext: !!audioContextRef.current,
        isInitialized: state.isInitialized
      });
      return;
    }

    try {
      setState(prev => ({ ...prev, isPlaying: true, error: null }));

      // Resume AudioContext if suspended (handles autoplay policies)
      if (audioContextRef.current.state === 'suspended') {
        console.log('Resuming suspended AudioContext...');
        await audioContextRef.current.resume();
        console.log('AudioContext resumed, state:', audioContextRef.current.state);
      }

      console.log(`Starting audio playback for ${direction} chunk (${base64Audio.length} chars)`);

      // Decode base64 to ArrayBuffer
      const binaryString = atob(base64Audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      console.log(`Decoded ${bytes.length} audio bytes`);

      // Convert to AudioBuffer
      const audioBuffer = await convertPCMToAudioBuffer(bytes.buffer, audioContextRef.current);

      if (audioBuffer) {
        console.log(`Created AudioBuffer: ${audioBuffer.duration.toFixed(2)}s, ${audioBuffer.sampleRate}Hz`);
        
        // Create and configure audio source
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        
        // Connect to destination (speakers)
        source.connect(audioContextRef.current.destination);

        // Handle playback completion
        source.onended = () => {
          console.log(`Audio playback completed for ${direction} chunk`);
          setState(prev => ({ ...prev, isPlaying: false }));
        };

        // Start playback
        source.start();

        console.log(`Successfully started playing ${direction} audio chunk (${audioBuffer.duration.toFixed(2)}s)`);
      } else {
        console.error('Failed to create AudioBuffer from PCM data');
        setState(prev => ({ ...prev, isPlaying: false, error: 'Failed to create AudioBuffer' }));
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown playback error';
      setState(prev => ({
        ...prev,
        isPlaying: false,
        error: errorMessage,
      }));
      console.error('Audio playback error:', error);
    }
  }, [enabled, state.isInitialized]);

  // Convert raw PCM data to AudioBuffer
  const convertPCMToAudioBuffer = async (
    arrayBuffer: ArrayBuffer, 
    audioContext: AudioContext
  ): Promise<AudioBuffer | null> => {
    try {
      console.log(`Converting PCM data: ${arrayBuffer.byteLength} bytes`);
      
      // Assuming 16-bit signed integers (little-endian)
      const dataView = new DataView(arrayBuffer);
      const samples = new Float32Array(arrayBuffer.byteLength / 2);

      console.log(`Expected ${samples.length} samples`);

      // Convert 16-bit signed integers to float32 values (-1.0 to 1.0)
      for (let i = 0; i < samples.length; i++) {
        const int16Value = dataView.getInt16(i * 2, true); // little-endian
        samples[i] = int16Value / 32768.0; // Convert to float32 range
      }

      // Create AudioBuffer with the sample rate from the audio context or our specified rate
      const bufferSampleRate = audioContext.sampleRate;
      console.log(`Creating AudioBuffer with sample rate: ${bufferSampleRate}Hz`);
      
      const audioBuffer = audioContext.createBuffer(
        1, // mono channel
        samples.length,
        bufferSampleRate
      );

      // Copy samples to buffer
      audioBuffer.copyToChannel(samples, 0);

      console.log(`🎵 AudioBuffer created successfully: ${audioBuffer.duration.toFixed(3)}s duration`);
      return audioBuffer;
    } catch (error) {
      console.error('PCM conversion error:', error);
      return null;
    }
  };

  // Cleanup function
  const cleanup = useCallback(() => {
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
      setState({
        isInitialized: false,
        isPlaying: false,
        error: null,
      });
      console.log('Audio player cleaned up');
    }
  }, []);

  // Initialize on mount and when enabled changes
  useEffect(() => {
    if (enabled && !state.isInitialized) {
      initializeAudioContext();
    } else if (!enabled && audioContextRef.current) {
      cleanup();
    }
  }, [enabled, state.isInitialized, initializeAudioContext, cleanup]);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  // Handle user interaction to enable audio (required by modern browsers)
  const handleUserInteraction = useCallback(async () => {
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      try {
        await audioContextRef.current.resume();
        console.log('AudioContext resumed after user interaction');
      } catch (error) {
        console.error('Failed to resume AudioContext:', error);
      }
    }
  }, []);

  // Add click listener to enable audio context (browsers require user interaction)
  useEffect(() => {
    if (enabled && state.isInitialized) {
      document.addEventListener('click', handleUserInteraction, { once: true });
      document.addEventListener('keydown', handleUserInteraction, { once: true });
      
      return () => {
        document.removeEventListener('click', handleUserInteraction);
        document.removeEventListener('keydown', handleUserInteraction);
      };
    }
  }, [enabled, state.isInitialized, handleUserInteraction]);

  return {
    // State
    isInitialized: state.isInitialized,
    isPlaying: state.isPlaying,
    error: state.error,
    
    // Actions
    playAudioChunk,
    initializeAudioContext,
    handleUserInteraction,
    cleanup,
  };
};
