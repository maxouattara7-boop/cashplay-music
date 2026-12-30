'use client';

import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { apiFetch } from '../lib/api';

export interface AudioTrack {
  id: string;
  title: string;
  artistName: string;
  coverUrl: string;
  audioUrl: string;
  durationSeconds: number;
  priceXOF: number;
  isPreview: boolean;
  isPurchased?: boolean;
  genre?: string;
}

interface AudioContextType {
  currentTrack: AudioTrack | null;
  isPlaying: boolean;
  isPlayingAd: boolean;
  progress: number;
  duration: number;
  volume: number;
  accumulatedListenSeconds: number;
  show30SecConversionModal: boolean;
  playTrack: (track: AudioTrack) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  setVolume: (level: number) => void;
  close30SecModal: () => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTrack, setCurrentTrack] = useState<AudioTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPlayingAd, setIsPlayingAd] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [accumulatedListenSeconds, setAccumulatedListenSeconds] = useState(0);
  const [show30SecConversionModal, setShow30SecConversionModal] = useState(false);
  const [hasPrompted30Sec, setHasPrompted30Sec] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<AudioTrack | null>(null);
  const isPlayingAdRef = useRef(false);
  const pendingTrackRef = useRef<AudioTrack | null>(null);
  const listenCounterRef = useRef(0);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    isPlayingAdRef.current = isPlayingAd;
  }, [isPlayingAd]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      audioRef.current = new Audio();
      audioRef.current.volume = volume;

      audioRef.current.ontimeupdate = () => {
        if (audioRef.current) {
          if (isPlayingAdRef.current) {
            if (audioRef.current.currentTime >= 30) {
              audioRef.current.pause();
              setIsPlayingAd(false);
              isPlayingAdRef.current = false;
              const nextTrack = pendingTrackRef.current;
              pendingTrackRef.current = null;
              if (nextTrack) {
                startActualTrack(nextTrack);
              } else {
                setIsPlaying(false);
              }
              return;
            }
            setProgress(audioRef.current.currentTime);
            setDuration(Math.min(30, audioRef.current.duration || 30));
            return;
          }

          const active = currentTrackRef.current;
          if (active?.isPreview && !active?.isPurchased && audioRef.current.currentTime >= 30) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setIsPlaying(false);
            setProgress(0);
            setShow30SecConversionModal(true);
            return;
          }
          setProgress(audioRef.current.currentTime);
          setDuration(audioRef.current.duration || 0);
        }
      };

      audioRef.current.onended = () => {
        if (isPlayingAdRef.current) {
          setIsPlayingAd(false);
          isPlayingAdRef.current = false;
          const nextTrack = pendingTrackRef.current;
          pendingTrackRef.current = null;
          if (nextTrack) {
            startActualTrack(nextTrack);
            return;
          }
        }
        setIsPlaying(false);
      };
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Décompte des 30 secondes d'écoute cumulée pour les visiteurs anonymes
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying && currentTrack?.isPreview && !hasPrompted30Sec) {
      timer = setInterval(() => {
        setAccumulatedListenSeconds((prev) => {
          const nextVal = prev + 1;
          if (nextVal >= 30) {
            setShow30SecConversionModal(true);
            setHasPrompted30Sec(true);
          }
          return nextVal;
        });
      }, 1000);
    }

    return () => clearInterval(timer);
  }, [isPlaying, currentTrack, hasPrompted30Sec]);

  const startActualTrack = (track: AudioTrack) => {
    if (!audioRef.current) return;
    setCurrentTrack(track);
    audioRef.current.src = track.audioUrl;
    audioRef.current.load();
    audioRef.current
      .play()
      .then(() => {
        setIsPlaying(true);
        if (!track.isPreview) {
          try {
            const rawUser = localStorage.getItem('cashplay_user');
            const parsed = rawUser ? JSON.parse(rawUser) : null;
            if (parsed?.token) {
              apiFetch(`/api/v1/tracks/${track.id}/stream`, {
                method: 'POST',
                token: parsed.token,
              }).catch(() => null);
            }
          } catch {
            // Ignore si localStorage indisponible
          }
        }
      })
      .catch((err) => console.log('Audio autoplay prevented:', err));
  };

  const playTrack = (track: AudioTrack) => {
    if (!audioRef.current) return;

    // Impossible de zapper pendant la pub audio de 30s (seule la pause reste autorisée)
    if (isPlayingAdRef.current) {
      pendingTrackRef.current = track;
      return;
    }

    if (currentTrack?.id === track.id) {
      togglePlay();
      return;
    }

    listenCounterRef.current += 1;
    const count = listenCounterRef.current;
    if (count === 5 || count >= 10) {
      if (count >= 10) listenCounterRef.current = 0;
      apiFetch<{ audioAd: { audioAdId?: string | null; title: string; artistName: string; audioUrl: string } | null }>(
        `/api/v1/ads/audio/next${track.genre ? `?genre=${encodeURIComponent(track.genre)}` : ''}`,
        { token: null }
      )
        .then((res) => {
          if (res?.audioAd?.audioUrl && audioRef.current) {
            pendingTrackRef.current = track;
            setIsPlayingAd(true);
            isPlayingAdRef.current = true;
            setCurrentTrack({
              id: `ad-${res.audioAd.audioAdId || 'spot'}`,
              title: res.audioAd.title,
              artistName: res.audioAd.artistName,
              coverUrl: '/cashplay-logo.jpg',
              audioUrl: res.audioAd.audioUrl,
              durationSeconds: 30,
              priceXOF: 0,
              isPreview: false,
            });
            audioRef.current.src = res.audioAd.audioUrl;
            audioRef.current.load();
            audioRef.current
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => {
                setIsPlayingAd(false);
                isPlayingAdRef.current = false;
                pendingTrackRef.current = null;
                startActualTrack(track);
              });
          } else {
            startActualTrack(track);
          }
        })
        .catch(() => startActualTrack(track));
      return;
    }

    startActualTrack(track);
  };

  const togglePlay = () => {
    if (!audioRef.current || !currentTrack) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => console.log('Playback error:', err));
    }
  };

  const seek = (seconds: number) => {
    if (isPlayingAdRef.current) return;
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      setProgress(seconds);
    }
  };

  const setVolume = (level: number) => {
    setVolumeState(level);
    if (audioRef.current) {
      audioRef.current.volume = level;
    }
  };

  const close30SecModal = () => {
    setShow30SecConversionModal(false);
  };

  return (
    <AudioContext.Provider
      value={{
        currentTrack,
        isPlaying,
        isPlayingAd,
        progress,
        duration,
        volume,
        accumulatedListenSeconds,
        show30SecConversionModal,
        playTrack,
        togglePlay,
        seek,
        setVolume,
        close30SecModal,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error('useAudio doit être utilisé à l intérieur d un AudioProvider');
  }
  return context;
};
