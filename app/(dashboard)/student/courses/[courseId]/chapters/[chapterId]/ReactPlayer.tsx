'use client'
import { Play } from 'lucide-react'
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'

interface ReactPlayerProps {
  url?: string
  courseId?: string
  sectionId?: string
  initialTime?: number
  playing?: boolean
  onProgress?: (p: { played: number; playedSeconds: number; loaded: number; loadedSeconds: number }) => void
  onReady?: () => void
  onPlay?: () => void
  onPause?: () => void
  onEnded?: () => void
  onTimeSaved?: (sectionId: string, seconds: number) => void
  volume?: number
  muted?: boolean
  controls?: boolean
  width?: string | number
  height?: string | number
  config?: any
  [key: string]: any
}

interface PlayerMethods {
  seekTo: (time: number, type?: 'seconds' | 'fraction') => void
  getCurrentTime: () => number
  getDuration: () => number
}

const SAVE_INTERVAL_MS = 10_000

const ReactPlayer = forwardRef<PlayerMethods, ReactPlayerProps>(
  (
    {
      url,
      courseId,
      sectionId,
      initialTime = 0,
      playing = false,
      onProgress,
      onReady,
      onPlay,
      onPause,
      onEnded,
      onTimeSaved,
      volume = 1,
      muted = false,
      controls = true,
      width = '100%',
      height = '100%',
      config = {},
      ...props
    },
    ref
  ) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const timeRef = useRef(0) // last known playback position
    const lastSavedAt = useRef(0)
    const onTimeSavedRef = useRef(onTimeSaved)
    onTimeSavedRef.current = onTimeSaved
    const [buffered, setBuffered] = useState(0)
    const [played, setPlayed] = useState(0)

    useImperativeHandle(ref, () => ({
      seekTo: (time, type = 'seconds') => {
        const v = videoRef.current
        if (!v) return
        v.currentTime = type === 'fraction' ? time * (v.duration || 0) : time
      },
      getCurrentTime: () => videoRef.current?.currentTime ?? 0,
      getDuration: () => videoRef.current?.duration ?? 0,
    }))

    const saveWatchTime = useCallback(
      (seconds: number) => {
        if (!courseId || !sectionId || !Number.isFinite(seconds) || seconds < 0) return
        fetch(`/api/courses/${courseId}/progress`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sectionId, watchTime: Math.floor(seconds) }),
          keepalive: true, // lets the request finish while the page is closing
        }).catch(() => {})
        onTimeSavedRef.current?.(sectionId, seconds)
      },
      [courseId, sectionId]
    )

    // Save the position when leaving the section or closing the tab
    useEffect(() => {
      const flush = () => {
        if (timeRef.current > 0) saveWatchTime(timeRef.current)
      }
      window.addEventListener('pagehide', flush)
      return () => {
        window.removeEventListener('pagehide', flush)
        flush()
      }
    }, [saveWatchTime])

    const handleLoadedMetadata = () => {
      const v = videoRef.current
      if (!v) return
      if (initialTime > 0 && initialTime < v.duration - 5) v.currentTime = initialTime
      onReady?.()
    }

    const handleTimeUpdate = () => {
      const v = videoRef.current
      if (!v || !v.duration) return
      const time = v.currentTime
      const loaded = v.buffered.length ? v.buffered.end(v.buffered.length - 1) / v.duration : 0

      timeRef.current = time
      setPlayed(time / v.duration)
      setBuffered(loaded)
      onProgress?.({
        played: time / v.duration,
        playedSeconds: time,
        loaded,
        loadedSeconds: loaded * v.duration,
      })

      // Throttled autosave (timeupdate fires several times a second)
      const now = Date.now()
      if (!v.paused && now - lastSavedAt.current >= SAVE_INTERVAL_MS) {
        lastSavedAt.current = now
        saveWatchTime(time)
      }
    }

    const handlePause = () => {
      const v = videoRef.current
      if (v && !v.ended) saveWatchTime(v.currentTime)
      onPause?.()
    }

    const handleEnded = () => {
      saveWatchTime(0) // a replay starts from the beginning
      timeRef.current = 0
      onEnded?.()
      onPause?.()
    }

    useEffect(() => {
      const v = videoRef.current
      if (!v) return
      if (playing) v.play().catch(() => onPause?.())
      else v.pause()
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playing])

    useEffect(() => {
      const v = videoRef.current
      if (!v) return
      v.volume = volume
      v.muted = muted
    }, [volume, muted])

    if (!url) {
      return (
        <div
          className="relative w-full h-full bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center"
          style={{ width, height }}
        >
          <div className="text-center text-gray-400">
            <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium">No video source</p>
          </div>
        </div>
      )
    }

    return (
      <div className="relative w-full h-full bg-black rounded-lg overflow-hidden" style={{ width, height }} {...props}>
        <video
          ref={videoRef}
          src={url}
          className="w-full h-full object-contain"
          controls={controls}
          controlsList={config?.file?.attributes?.controlsList}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => onPlay?.()}
          onPause={handlePause}
          onEnded={handleEnded}
          onError={() => console.error('Video failed to load:', url)}
          preload="metadata"
          playsInline
        />

        {!controls && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
            <div className="absolute h-full bg-gray-600" style={{ width: `${buffered * 100}%` }} />
            <div className="absolute h-full bg-red-600" style={{ width: `${played * 100}%` }} />
          </div>
        )}
      </div>
    )
  }
)

ReactPlayer.displayName = 'ReactPlayer'
export default ReactPlayer
