import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { MusicTrack } from '../catalog/types';

/* eslint-disable no-unused-vars -- the legacy parser flags type-only tuple names */
interface PlaybackContextValue {
  activeTrack: MusicTrack | null;
  queue: MusicTrack[];
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  unavailableReason: string | null;
  playTrack: (...args: [MusicTrack, MusicTrack[]?]) => Promise<void>;
  togglePlayback: () => Promise<void>;
  seek: (...args: [number]) => void;
  setVolume: (...args: [number]) => void;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  close: () => void;
}
/* eslint-enable no-unused-vars */

const PlaybackContext = createContext<PlaybackContextValue | null>(null);

export function PlaybackProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<MusicTrack | null>(null);
  const [queue, setQueue] = useState<MusicTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volumeState, setVolumeState] = useState(0.8);
  const [unavailableReason, setUnavailableReason] = useState<string | null>(
    null
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volumeState;
    audioRef.current = audio;
    const updateTime = () =>
      setCurrentTime(
        Number.isFinite(audio.currentTime) ? audio.currentTime : 0
      );
    const updateDuration = () =>
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('durationchange', updateDuration);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('durationchange', updateDuration);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audioRef.current = null;
    };
    // The audio element is intentionally created once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playTrack = useCallback(
    async (track: MusicTrack, nextQueue: MusicTrack[] = [track]) => {
      setActiveTrack(track);
      setQueue(nextQueue.length ? nextQueue : [track]);
      setCurrentTime(0);
      setUnavailableReason(null);
      const audio = audioRef.current;
      if (!audio || !track.audioUrl) {
        setIsPlaying(false);
        setUnavailableReason(
          'A playable preview is not available for this track.'
        );
        return;
      }
      if (audio.src !== track.audioUrl) {
        audio.src = track.audioUrl;
        audio.load();
      }
      try {
        await audio.play();
      } catch {
        setIsPlaying(false);
        setUnavailableReason(
          'Playback was blocked. Choose play again to continue.'
        );
      }
    },
    []
  );

  const togglePlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !activeTrack?.audioUrl) {
      setUnavailableReason(
        'A playable preview is not available for this track.'
      );
      return;
    }
    if (audio.paused) {
      try {
        await audio.play();
        setUnavailableReason(null);
      } catch {
        setUnavailableReason(
          'Playback was blocked. Choose play again to continue.'
        );
      }
    } else {
      audio.pause();
    }
  }, [activeTrack]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(seconds)) return;
      audio.currentTime = Math.max(0, Math.min(seconds, duration || seconds));
      setCurrentTime(audio.currentTime);
    },
    [duration]
  );

  const setVolume = useCallback((nextVolume: number) => {
    const safeVolume = Math.max(0, Math.min(nextVolume, 1));
    setVolumeState(safeVolume);
    if (audioRef.current) audioRef.current.volume = safeVolume;
  }, []);

  const move = useCallback(
    async (direction: -1 | 1) => {
      if (!activeTrack || queue.length < 2) return;
      const index = queue.findIndex((track) => track.id === activeTrack.id);
      const nextIndex = (index + direction + queue.length) % queue.length;
      await playTrack(queue[nextIndex], queue);
    },
    [activeTrack, playTrack, queue]
  );

  const close = useCallback(() => {
    audioRef.current?.pause();
    setActiveTrack(null);
    setQueue([]);
    setCurrentTime(0);
    setDuration(0);
    setUnavailableReason(null);
  }, []);

  const value = useMemo<PlaybackContextValue>(
    () => ({
      activeTrack,
      queue,
      isPlaying,
      currentTime,
      duration,
      volume: volumeState,
      unavailableReason,
      playTrack,
      togglePlayback,
      seek,
      setVolume,
      next: () => move(1),
      previous: () => move(-1),
      close,
    }),
    [
      activeTrack,
      close,
      currentTime,
      duration,
      isPlaying,
      move,
      playTrack,
      queue,
      seek,
      setVolume,
      togglePlayback,
      unavailableReason,
      volumeState,
    ]
  );

  return (
    <PlaybackContext.Provider value={value}>
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback() {
  const context = useContext(PlaybackContext);
  if (!context)
    throw new Error('usePlayback must be used within PlaybackProvider');
  return context;
}
