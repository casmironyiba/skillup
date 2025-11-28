import {
  Play,
  Pause,
  Database,
  Save
} from "lucide-react";
import React, { useState, useEffect, forwardRef, useRef, useImperativeHandle } from "react";
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase-services/firebaseConfig';

// Types
interface ReactPlayerProps {
  url?: string;
  courseId?: string;
  sectionId?: string;
  userId?: string;
  playing?: boolean;
  onProgress?: (progress: {
    played: number;
    playedSeconds: number;
    loaded: number;
    loadedSeconds: number;
  }) => void;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  volume?: number;
  muted?: boolean;
  controls?: boolean;
  width?: string | number;
  height?: string | number;
  config?: object;
  [key: string]: any;
}

interface CourseProgress {
  userId: string;
  courseId: string;
  currentSection: string;
  completedSections: string[];
  totalProgress: number;
  lastWatchedAt: string;
  currentVideoTime: number;
  currentVideoUrl: string;
  sectionProgress: {
    [sectionId: string]: {
      completed: boolean;
      watchTime: number;
      lastWatched: string;
    };
  };
}

// Player methods interface for ref
interface PlayerMethods {
  seekTo: (time: number, type?: 'seconds' | 'fraction') => void;
  getCurrentTime: () => number;
  getDuration: () => number;
}

const ReactPlayer = forwardRef<PlayerMethods, ReactPlayerProps>(({ 
  url,
  courseId,
  sectionId,
  userId,
  playing = false,
  onProgress,
  onReady,
  onPlay,
  onPause,
  volume = 1,
  muted = false,
  controls = true,
  width = "100%",
  height = "100%",
  config = {},
  ...props 
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [firebaseStatus, setFirebaseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [saveStatus, setSaveStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
  const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Expose player methods via ref
  useImperativeHandle(ref, () => ({
    seekTo: (time: number, type: 'seconds' | 'fraction' = 'seconds') => {
      if (videoRef.current) {
        if (type === 'fraction') {
          videoRef.current.currentTime = time * duration;
        } else {
          videoRef.current.currentTime = time;
        }
      }
    },
    getCurrentTime: () => currentTime,
    getDuration: () => duration,
  }));

  // Initialize Firebase connection
  useEffect(() => {
    if (db) {
      setFirebaseStatus('connected');
    } else {
      setFirebaseStatus('error');
    }
  }, []);

  const loadProgress = async () => {
    if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
    try {
      const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
      const progressSnap = await getDoc(progressRef);
      
      let progress: CourseProgress;
      
      if (progressSnap.exists()) {
        progress = progressSnap.data() as CourseProgress;
        
        if (!progress.sectionProgress || typeof progress.sectionProgress !== 'object') {
          progress.sectionProgress = {};
        }
        
        if (!progress.sectionProgress[sectionId]) {
          progress.sectionProgress[sectionId] = {
            completed: false,
            watchTime: 0,
            lastWatched: new Date().toISOString()
          };
        }
      } else {
        progress = {
          userId,
          courseId,
          currentSection: sectionId,
          completedSections: [],
          totalProgress: 0,
          lastWatchedAt: new Date().toISOString(),
          currentVideoTime: 0,
          currentVideoUrl: url || '',
          sectionProgress: {
            [sectionId]: {
              completed: false,
              watchTime: 0,
              lastWatched: new Date().toISOString()
            }
          }
        }
      }
      
      setCourseProgress(progress);
      const watchTime = progress.sectionProgress?.[sectionId]?.watchTime ?? 0;
      
      // Seek to saved position when video is loaded
      if (videoRef.current && isLoaded && watchTime > 0) {
        videoRef.current.currentTime = watchTime;
      }
      
    } catch (error) {
      console.error('Error loading progress:', error);
      setFirebaseStatus('error');
    }
  };

  const saveProgress = async (videoTime: number, completed = false) => {
    if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;

    try {
      setSaveStatus('saving');
      
      const progressData: CourseProgress = {
        userId,
        courseId,
        currentSection: sectionId,
        completedSections: completed 
          ? [...new Set([...(courseProgress?.completedSections || []), sectionId])]
          : (courseProgress?.completedSections || []),
        totalProgress: duration > 0 ? Math.round((videoTime / duration) * 100) : 0,
        lastWatchedAt: new Date().toISOString(),
        currentVideoTime: videoTime,
        currentVideoUrl: url || '',
        sectionProgress: {
          ...courseProgress?.sectionProgress,
          [sectionId]: {
            completed,
            watchTime: videoTime,
            lastWatched: new Date().toISOString()
          }
        }
      };

      const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
      await setDoc(progressRef, progressData, { merge: true });
      
      setCourseProgress(progressData);
      setSaveStatus('saved');
      
      setTimeout(() => setSaveStatus(''), 2000);
    } catch (error) {
      console.error('Error saving progress:', error);
      setSaveStatus('error');
      setTimeout(() => setSaveStatus(''), 2000);
    }
  };

  // Load progress when Firebase is ready
  useEffect(() => {
    if (firebaseStatus === 'connected' && courseId && userId && sectionId) {
      loadProgress();
    }
  }, [courseId, userId, sectionId, firebaseStatus]);

  // Handle video events
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
      setIsLoaded(true);
      onReady?.();
      console.log('Video loaded successfully, duration:', videoRef.current.duration);
      
      // Load saved progress after video is ready
      if (courseProgress?.sectionProgress?.[sectionId || '']?.watchTime) {
        const savedTime = courseProgress.sectionProgress[sectionId || ''].watchTime;
        videoRef.current.currentTime = savedTime;
      }
    }
  };

  const handleError = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    console.error('Video error:', e);
    const video = e.currentTarget;
    console.error('Video error code:', video.error?.code);
    console.error('Video error message:', video.error?.message);
    console.error('Video src:', video.src);
    console.error('Video readyState:', video.readyState);
    console.error('Video networkState:', video.networkState);
  };

  const handleCanPlay = () => {
    console.log('Video can play - ready to start playback');
  };

  const handleLoadStart = () => {
    console.log('Video load started for URL:', url);
  };

  const handleWaiting = () => {
    console.log('Video is waiting for data');
  };

  const handleSeeking = () => {
    console.log('Video is seeking');
  };

  const handleSeeked = () => {
    console.log('Video seek completed');
  };

  const handleStalled = () => {
    console.warn('Video download has stalled');
  };

  const handleSuspend = () => {
    console.log('Video loading has been suspended');
  };

  const handleProgress = () => {
    if (videoRef.current && videoRef.current.buffered.length > 0) {
      const buffered = videoRef.current.buffered.end(0);
      console.log('Video buffered:', buffered, 'seconds');
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const time = videoRef.current.currentTime;
      const dur = videoRef.current.duration;
      
      setCurrentTime(time);
      
      // Calculate buffered
      if (videoRef.current.buffered.length > 0) {
        const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
        setBuffered(bufferedEnd / dur);
      }

      // Call progress callback
      onProgress?.({
        played: time / dur,
        playedSeconds: time,
        loaded: buffered,
        loadedSeconds: buffered * dur
      });

      // Auto-save every 10 seconds
      if (Math.floor(time) % 10 === 0 && Math.floor(time) > 0) {
        saveProgress(time);
      }
    }
  };

  const handleEnded = () => {
    if (duration > 0) {
      saveProgress(duration, true);
    }
    onPause?.();
  };

  const handlePlay = () => {
    onPlay?.();
  };

  const handlePause = () => {
    if (videoRef.current) {
      saveProgress(videoRef.current.currentTime);
    }
    onPause?.();
  };

  // Control playback
  useEffect(() => {
    if (videoRef.current) {
      if (playing) {
        videoRef.current.play().catch(console.error);
      } else {
        videoRef.current.pause();
      }
    }
  }, [playing]);

  // Control volume
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = muted;
    }
  }, [volume, muted]);

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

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
    );
  }

  return (
    <div 
      className="relative w-full h-full bg-black rounded-lg overflow-hidden" 
      style={{ width, height }} 
      {...props}
    >
      {/* Actual HTML5 Video Element */}
      <video
        ref={videoRef}
        src={url}
        className="w-full h-full object-cover"
        controls={controls}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onPlay={handlePlay}
        onPause={handlePause}
        onError={handleError}
        onCanPlay={handleCanPlay}
        onLoadStart={handleLoadStart}
        onWaiting={handleWaiting}
        onSeeking={handleSeeking}
        onSeeked={handleSeeked}
        onStalled={handleStalled}
        onSuspend={handleSuspend}
        onProgress={handleProgress}
        preload="metadata"
        playsInline
        muted={muted}
      />

      {/* Firebase Status Indicators */}
      <div className="absolute top-4 right-4 space-y-2 z-10">
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
          firebaseStatus === 'connected' ? 'bg-green-600/80 text-white' :
          firebaseStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-yellow-600/80 text-black'
        }`}>
          <Database className="w-3 h-3" />
          <span className="capitalize">{firebaseStatus}</span>
        </div>
        
        {saveStatus && (
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
            saveStatus === 'saved' ? 'bg-green-600/80 text-white' :
            saveStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-blue-600/80 text-white'
          }`}>
            <Save className="w-3 h-3" />
            <span className="capitalize">{saveStatus}</span>
          </div>
        )}
      </div>

      {/* Progress indicator for completed sections */}
      {courseProgress?.sectionProgress[sectionId || '']?.completed && (
        <div className="absolute top-4 left-4 bg-green-600/80 text-white px-3 py-1 rounded-full text-xs font-medium z-10">
          Section Completed
        </div>
      )}

      {/* Custom progress bar (optional - only if you want to hide default controls) */}
      {!controls && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
          <div 
            className="absolute h-full bg-gray-600 transition-all duration-200"
            style={{ width: `${buffered * 100}%` }}
          />
          <div 
            className="absolute h-full bg-red-600 transition-all duration-200"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
      )}
    </div>
  );
});

ReactPlayer.displayName = 'ReactPlayer';
export default ReactPlayer;

// import {
//   Play,
//   Pause,
//   Database,
//   Save
// } from "lucide-react";
// import React, { useState, useEffect, forwardRef, useRef, useImperativeHandle } from "react";
// import { doc, getDoc, setDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebase-services/firebaseConfig';
//
// // Types
// interface ReactPlayerProps {
//   url?: string;
//   courseId?: string;
//   sectionId?: string;
//   userId?: string;
//   playing?: boolean;
//   onProgress?: (progress: {
//     played: number;
//     playedSeconds: number;
//     loaded: number;
//     loadedSeconds: number;
//   }) => void;
//   onReady?: () => void;
//   onPlay?: () => void;
//   onPause?: () => void;
//   volume?: number;
//   muted?: boolean;
//   controls?: boolean;
//   width?: string | number;
//   height?: string | number;
//   config?: object;
//   [key: string]: any;
// }
//
// interface CourseProgress {
//   userId: string;
//   courseId: string;
//   currentSection: string;
//   completedSections: string[];
//   totalProgress: number;
//   lastWatchedAt: string;
//   currentVideoTime: number;
//   currentVideoUrl: string;
//   sectionProgress: {
//     [sectionId: string]: {
//       completed: boolean;
//       watchTime: number;
//       lastWatched: string;
//     };
//   };
// }
//
// // Player methods interface for ref
// interface PlayerMethods {
//   seekTo: (time: number, type?: 'seconds' | 'fraction') => void;
//   getCurrentTime: () => number;
//   getDuration: () => number;
// }
//
// const ReactPlayer = forwardRef<PlayerMethods, ReactPlayerProps>(({ 
//   url,
//   courseId,
//   sectionId,
//   userId,
//   playing = false,
//   onProgress,
//   onReady,
//   onPlay,
//   onPause,
//   volume = 1,
//   muted = false,
//   controls = true,
//   width = "100%",
//   height = "100%",
//   config = {},
//   ...props 
// }, ref) => {
//   const videoRef = useRef<HTMLVideoElement>(null);
//   const [currentTime, setCurrentTime] = useState(0);
//   const [duration, setDuration] = useState(0);
//   const [buffered, setBuffered] = useState(0);
//   const [firebaseStatus, setFirebaseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
//   const [saveStatus, setSaveStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
//   const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(null);
//   const [isLoaded, setIsLoaded] = useState(false);
//
//   // Expose player methods via ref
//   useImperativeHandle(ref, () => ({
//     seekTo: (time: number, type: 'seconds' | 'fraction' = 'seconds') => {
//       if (videoRef.current) {
//         if (type === 'fraction') {
//           videoRef.current.currentTime = time * duration;
//         } else {
//           videoRef.current.currentTime = time;
//         }
//       }
//     },
//     getCurrentTime: () => currentTime,
//     getDuration: () => duration,
//   }));
//
//   // Initialize Firebase connection
//   useEffect(() => {
//     if (db) {
//       setFirebaseStatus('connected');
//     } else {
//       setFirebaseStatus('error');
//     }
//   }, []);
//
//   const loadProgress = async () => {
//     if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//     try {
//       const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//       const progressSnap = await getDoc(progressRef);
//       
//       let progress: CourseProgress;
//       
//       if (progressSnap.exists()) {
//         progress = progressSnap.data() as CourseProgress;
//         
//         if (!progress.sectionProgress || typeof progress.sectionProgress !== 'object') {
//           progress.sectionProgress = {};
//         }
//         
//         if (!progress.sectionProgress[sectionId]) {
//           progress.sectionProgress[sectionId] = {
//             completed: false,
//             watchTime: 0,
//             lastWatched: new Date().toISOString()
//           };
//         }
//       } else {
//         progress = {
//           userId,
//           courseId,
//           currentSection: sectionId,
//           completedSections: [],
//           totalProgress: 0,
//           lastWatchedAt: new Date().toISOString(),
//           currentVideoTime: 0,
//           currentVideoUrl: url || '',
//           sectionProgress: {
//             [sectionId]: {
//               completed: false,
//               watchTime: 0,
//               lastWatched: new Date().toISOString()
//             }
//           }
//         }
//       }
//       
//       setCourseProgress(progress);
//       const watchTime = progress.sectionProgress?.[sectionId]?.watchTime ?? 0;
//       
//       // Seek to saved position when video is loaded
//       if (videoRef.current && isLoaded && watchTime > 0) {
//         videoRef.current.currentTime = watchTime;
//       }
//       
//     } catch (error) {
//       console.error('Error loading progress:', error);
//       setFirebaseStatus('error');
//     }
//   };
//
//   const saveProgress = async (videoTime: number, completed = false) => {
//     if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//
//     try {
//       setSaveStatus('saving');
//       
//       const progressData: CourseProgress = {
//         userId,
//         courseId,
//         currentSection: sectionId,
//         completedSections: completed 
//           ? [...new Set([...(courseProgress?.completedSections || []), sectionId])]
//           : (courseProgress?.completedSections || []),
//         totalProgress: duration > 0 ? Math.round((videoTime / duration) * 100) : 0,
//         lastWatchedAt: new Date().toISOString(),
//         currentVideoTime: videoTime,
//         currentVideoUrl: url || '',
//         sectionProgress: {
//           ...courseProgress?.sectionProgress,
//           [sectionId]: {
//             completed,
//             watchTime: videoTime,
//             lastWatched: new Date().toISOString()
//           }
//         }
//       };
//
//       const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//       await setDoc(progressRef, progressData, { merge: true });
//       
//       setCourseProgress(progressData);
//       setSaveStatus('saved');
//       
//       setTimeout(() => setSaveStatus(''), 2000);
//     } catch (error) {
//       console.error('Error saving progress:', error);
//       setSaveStatus('error');
//       setTimeout(() => setSaveStatus(''), 2000);
//     }
//   };
//
//   // Load progress when Firebase is ready
//   useEffect(() => {
//     if (firebaseStatus === 'connected' && courseId && userId && sectionId) {
//       loadProgress();
//     }
//   }, [courseId, userId, sectionId, firebaseStatus]);
//
//   // Handle video events
//   const handleLoadedMetadata = () => {
//     if (videoRef.current) {
//       setDuration(videoRef.current.duration);
//       setIsLoaded(true);
//       onReady?.();
//       console.log('Video loaded successfully, duration:', videoRef.current.duration);
//       
//       // Load saved progress after video is ready
//       if (courseProgress?.sectionProgress?.[sectionId || '']?.watchTime) {
//         const savedTime = courseProgress.sectionProgress[sectionId || ''].watchTime;
//         videoRef.current.currentTime = savedTime;
//       }
//     }
//   };
//
//   const handleError = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
//     console.error('Video error:', e);
//     const video = e.currentTarget;
//     console.error('Video error code:', video.error?.code);
//     console.error('Video error message:', video.error?.message);
//   };
//
//   const handleCanPlay = () => {
//     console.log('Video can play');
//   };
//
//   const handleLoadStart = () => {
//     console.log('Video load started');
//   };
//
//   const handleTimeUpdate = () => {
//     if (videoRef.current) {
//       const time = videoRef.current.currentTime;
//       const dur = videoRef.current.duration;
//       
//       setCurrentTime(time);
//       
//       // Calculate buffered
//       if (videoRef.current.buffered.length > 0) {
//         const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
//         setBuffered(bufferedEnd / dur);
//       }
//
//       // Call progress callback
//       onProgress?.({
//         played: time / dur,
//         playedSeconds: time,
//         loaded: buffered,
//         loadedSeconds: buffered * dur
//       });
//
//       // Auto-save every 10 seconds
//       if (Math.floor(time) % 10 === 0 && Math.floor(time) > 0) {
//         saveProgress(time);
//       }
//     }
//   };
//
//   const handleEnded = () => {
//     if (duration > 0) {
//       saveProgress(duration, true);
//     }
//     onPause?.();
//   };
//
//   const handlePlay = () => {
//     onPlay?.();
//   };
//
//   const handlePause = () => {
//     if (videoRef.current) {
//       saveProgress(videoRef.current.currentTime);
//     }
//     onPause?.();
//   };
//
//   // Control playback
//   useEffect(() => {
//     if (videoRef.current) {
//       if (playing) {
//         videoRef.current.play().catch(console.error);
//       } else {
//         videoRef.current.pause();
//       }
//     }
//   }, [playing]);
//
//   // Control volume
//   useEffect(() => {
//     if (videoRef.current) {
//       videoRef.current.volume = volume;
//       videoRef.current.muted = muted;
//     }
//   }, [volume, muted]);
//
//   const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
//
//   if (!url) {
//     return (
//       <div 
//         className="relative w-full h-full bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center" 
//         style={{ width, height }}
//       >
//         <div className="text-center text-gray-400">
//           <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
//           <p className="text-lg font-medium">No video source</p>
//         </div>
//       </div>
//     );
//   }
//
//   return (
//     <div 
//       className="relative w-full h-full bg-black rounded-lg overflow-hidden" 
//       style={{ width, height }} 
//       {...props}
//     >
//       {/* Actual HTML5 Video Element */}
//       <video
//         ref={videoRef}
//         src={url}
//         className="w-full h-full object-cover"
//         controls={controls}
//         onLoadedMetadata={handleLoadedMetadata}
//         onTimeUpdate={handleTimeUpdate}
//         onEnded={handleEnded}
//         onPlay={handlePlay}
//         onPause={handlePause}
//         onError={handleError}
//         onCanPlay={handleCanPlay}
//         onLoadStart={handleLoadStart}
//         preload="metadata"
//         crossOrigin="anonymous"
//         playsInline
//       />
//
//       {/* Firebase Status Indicators */}
//       <div className="absolute top-4 right-4 space-y-2 z-10">
//         <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//           firebaseStatus === 'connected' ? 'bg-green-600/80 text-white' :
//           firebaseStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-yellow-600/80 text-black'
//         }`}>
//           <Database className="w-3 h-3" />
//           <span className="capitalize">{firebaseStatus}</span>
//         </div>
//         
//         {saveStatus && (
//           <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//             saveStatus === 'saved' ? 'bg-green-600/80 text-white' :
//             saveStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-blue-600/80 text-white'
//           }`}>
//             <Save className="w-3 h-3" />
//             <span className="capitalize">{saveStatus}</span>
//           </div>
//         )}
//       </div>
//
//       {/* Progress indicator for completed sections */}
//       {courseProgress?.sectionProgress[sectionId || '']?.completed && (
//         <div className="absolute top-4 left-4 bg-green-600/80 text-white px-3 py-1 rounded-full text-xs font-medium z-10">
//           Section Completed
//         </div>
//       )}
//
//       {/* Custom progress bar (optional - only if you want to hide default controls) */}
//       {!controls && (
//         <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
//           <div 
//             className="absolute h-full bg-gray-600 transition-all duration-200"
//             style={{ width: `${buffered * 100}%` }}
//           />
//           <div 
//             className="absolute h-full bg-red-600 transition-all duration-200"
//             style={{ width: `${progressPercentage}%` }}
//           />
//         </div>
//       )}
//     </div>
//   );
// });
//
// ReactPlayer.displayName = 'ReactPlayer';
// export default ReactPlayer;
// import {
//   Play,
//   Pause,
//   Database,
//   Save
// } from "lucide-react";
// import React, { useState, useEffect, forwardRef, useRef, useImperativeHandle } from "react";
// import { doc, getDoc, setDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebase-services/firebaseConfig';
//
// // Types
// interface ReactPlayerProps {
//   url?: string;
//   courseId?: string;
//   sectionId?: string;
//   userId?: string;
//   playing?: boolean;
//   onProgress?: (progress: {
//     played: number;
//     playedSeconds: number;
//     loaded: number;
//     loadedSeconds: number;
//   }) => void;
//   onReady?: () => void;
//   onPlay?: () => void;
//   onPause?: () => void;
//   volume?: number;
//   muted?: boolean;
//   controls?: boolean;
//   width?: string | number;
//   height?: string | number;
//   config?: object;
//   [key: string]: any;
// }
//
// interface CourseProgress {
//   userId: string;
//   courseId: string;
//   currentSection: string;
//   completedSections: string[];
//   totalProgress: number;
//   lastWatchedAt: string;
//   currentVideoTime: number;
//   currentVideoUrl: string;
//   sectionProgress: {
//     [sectionId: string]: {
//       completed: boolean;
//       watchTime: number;
//       lastWatched: string;
//     };
//   };
// }
//
// // Player methods interface for ref
// interface PlayerMethods {
//   seekTo: (time: number, type?: 'seconds' | 'fraction') => void;
//   getCurrentTime: () => number;
//   getDuration: () => number;
// }
//
// const ReactPlayer = forwardRef<PlayerMethods, ReactPlayerProps>(({ 
//   url,
//   courseId,
//   sectionId,
//   userId,
//   playing = false,
//   onProgress,
//   onReady,
//   onPlay,
//   onPause,
//   volume = 1,
//   muted = false,
//   controls = true,
//   width = "100%",
//   height = "100%",
//   config = {},
//   ...props 
// }, ref) => {
//   const videoRef = useRef<HTMLVideoElement>(null);
//   const [currentTime, setCurrentTime] = useState(0);
//   const [duration, setDuration] = useState(0);
//   const [buffered, setBuffered] = useState(0);
//   const [firebaseStatus, setFirebaseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
//   const [saveStatus, setSaveStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
//   const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(null);
//   const [isLoaded, setIsLoaded] = useState(false);
//
//   // Expose player methods via ref
//   useImperativeHandle(ref, () => ({
//     seekTo: (time: number, type: 'seconds' | 'fraction' = 'seconds') => {
//       if (videoRef.current) {
//         if (type === 'fraction') {
//           videoRef.current.currentTime = time * duration;
//         } else {
//           videoRef.current.currentTime = time;
//         }
//       }
//     },
//     getCurrentTime: () => currentTime,
//     getDuration: () => duration,
//   }));
//
//   // Initialize Firebase connection
//   useEffect(() => {
//     if (db) {
//       setFirebaseStatus('connected');
//     } else {
//       setFirebaseStatus('error');
//     }
//   }, []);
//
//   const loadProgress = async () => {
//     if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//     try {
//       const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//       const progressSnap = await getDoc(progressRef);
//       
//       let progress: CourseProgress;
//       
//       if (progressSnap.exists()) {
//         progress = progressSnap.data() as CourseProgress;
//         
//         if (!progress.sectionProgress || typeof progress.sectionProgress !== 'object') {
//           progress.sectionProgress = {};
//         }
//         
//         if (!progress.sectionProgress[sectionId]) {
//           progress.sectionProgress[sectionId] = {
//             completed: false,
//             watchTime: 0,
//             lastWatched: new Date().toISOString()
//           };
//         }
//       } else {
//         progress = {
//           userId,
//           courseId,
//           currentSection: sectionId,
//           completedSections: [],
//           totalProgress: 0,
//           lastWatchedAt: new Date().toISOString(),
//           currentVideoTime: 0,
//           currentVideoUrl: url || '',
//           sectionProgress: {
//             [sectionId]: {
//               completed: false,
//               watchTime: 0,
//               lastWatched: new Date().toISOString()
//             }
//           }
//         }
//       }
//       
//       setCourseProgress(progress);
//       const watchTime = progress.sectionProgress?.[sectionId]?.watchTime ?? 0;
//       
//       // Seek to saved position when video is loaded
//       if (videoRef.current && isLoaded && watchTime > 0) {
//         videoRef.current.currentTime = watchTime;
//       }
//       
//     } catch (error) {
//       console.error('Error loading progress:', error);
//       setFirebaseStatus('error');
//     }
//   };
//
//   const saveProgress = async (videoTime: number, completed = false) => {
//     if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//
//     try {
//       setSaveStatus('saving');
//       
//       const progressData: CourseProgress = {
//         userId,
//         courseId,
//         currentSection: sectionId,
//         completedSections: completed 
//           ? [...new Set([...(courseProgress?.completedSections || []), sectionId])]
//           : (courseProgress?.completedSections || []),
//         totalProgress: duration > 0 ? Math.round((videoTime / duration) * 100) : 0,
//         lastWatchedAt: new Date().toISOString(),
//         currentVideoTime: videoTime,
//         currentVideoUrl: url || '',
//         sectionProgress: {
//           ...courseProgress?.sectionProgress,
//           [sectionId]: {
//             completed,
//             watchTime: videoTime,
//             lastWatched: new Date().toISOString()
//           }
//         }
//       };
//
//       const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//       await setDoc(progressRef, progressData, { merge: true });
//       
//       setCourseProgress(progressData);
//       setSaveStatus('saved');
//       
//       setTimeout(() => setSaveStatus(''), 2000);
//     } catch (error) {
//       console.error('Error saving progress:', error);
//       setSaveStatus('error');
//       setTimeout(() => setSaveStatus(''), 2000);
//     }
//   };
//
//   // Load progress when Firebase is ready
//   useEffect(() => {
//     if (firebaseStatus === 'connected' && courseId && userId && sectionId) {
//       loadProgress();
//     }
//   }, [courseId, userId, sectionId, firebaseStatus]);
//
//   // Handle video events
//   const handleLoadedMetadata = () => {
//     if (videoRef.current) {
//       setDuration(videoRef.current.duration);
//       setIsLoaded(true);
//       onReady?.();
//       
//       // Load saved progress after video is ready
//       if (courseProgress?.sectionProgress?.[sectionId || '']?.watchTime) {
//         const savedTime = courseProgress.sectionProgress[sectionId || ''].watchTime;
//         videoRef.current.currentTime = savedTime;
//       }
//     }
//   };
//
//   const handleTimeUpdate = () => {
//     if (videoRef.current) {
//       const time = videoRef.current.currentTime;
//       const dur = videoRef.current.duration;
//       
//       setCurrentTime(time);
//       
//       // Calculate buffered
//       if (videoRef.current.buffered.length > 0) {
//         const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
//         setBuffered(bufferedEnd / dur);
//       }
//
//       // Call progress callback
//       onProgress?.({
//         played: time / dur,
//         playedSeconds: time,
//         loaded: buffered,
//         loadedSeconds: buffered * dur
//       });
//
//       // Auto-save every 10 seconds
//       if (Math.floor(time) % 10 === 0 && Math.floor(time) > 0) {
//         saveProgress(time);
//       }
//     }
//   };
//
//   const handleEnded = () => {
//     if (duration > 0) {
//       saveProgress(duration, true);
//     }
//     onPause?.();
//   };
//
//   const handlePlay = () => {
//     onPlay?.();
//   };
//
//   const handlePause = () => {
//     if (videoRef.current) {
//       saveProgress(videoRef.current.currentTime);
//     }
//     onPause?.();
//   };
//
//   // Control playback
//   useEffect(() => {
//     if (videoRef.current) {
//       if (playing) {
//         videoRef.current.play().catch(console.error);
//       } else {
//         videoRef.current.pause();
//       }
//     }
//   }, [playing]);
//
//   // Control volume
//   useEffect(() => {
//     if (videoRef.current) {
//       videoRef.current.volume = volume;
//       videoRef.current.muted = muted;
//     }
//   }, [volume, muted]);
//
//   const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
//
//   if (!url) {
//     return (
//       <div 
//         className="relative w-full h-full bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center" 
//         style={{ width, height }}
//       >
//         <div className="text-center text-gray-400">
//           <Play className="w-16 h-16 mx-auto mb-4 opacity-50" />
//           <p className="text-lg font-medium">No video source</p>
//         </div>
//       </div>
//     );
//   }
//
//   return (
//     <div 
//       className="relative w-full h-full bg-black rounded-lg overflow-hidden" 
//       style={{ width, height }} 
//       {...props}
//     >
//       {/* Actual HTML5 Video Element */}
//       <video
//         ref={videoRef}
//         src={url}
//         className="w-full h-full object-cover"
//         controls={controls}
//         onLoadedMetadata={handleLoadedMetadata}
//         onTimeUpdate={handleTimeUpdate}
//         onEnded={handleEnded}
//         onPlay={handlePlay}
//         onPause={handlePause}
//         preload="metadata"
//         crossOrigin="anonymous"
//         autoPlay
//       />
//
//       {/* Firebase Status Indicators */}
//       <div className="absolute top-4 right-4 space-y-2 z-10">
//         <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//           firebaseStatus === 'connected' ? 'bg-green-600/80 text-white' :
//           firebaseStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-yellow-600/80 text-black'
//         }`}>
//           <Database className="w-3 h-3" />
//           <span className="capitalize">{firebaseStatus}</span>
//         </div>
//         
//         {saveStatus && (
//           <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//             saveStatus === 'saved' ? 'bg-green-600/80 text-white' :
//             saveStatus === 'error' ? 'bg-red-600/80 text-white' : 'bg-blue-600/80 text-white'
//           }`}>
//             <Save className="w-3 h-3" />
//             <span className="capitalize">{saveStatus}</span>
//           </div>
//         )}
//       </div>
//
//       {/* Progress indicator for completed sections */}
//       {courseProgress?.sectionProgress[sectionId || '']?.completed && (
//         <div className="absolute top-4 left-4 bg-green-600/80 text-white px-3 py-1 rounded-full text-xs font-medium z-10">
//           Section Completed
//         </div>
//       )}
//
//       {/* Custom progress bar (optional - only if you want to hide default controls) */}
//       {!controls && (
//         <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-800">
//           <div 
//             className="absolute h-full bg-gray-600 transition-all duration-200"
//             style={{ width: `${buffered * 100}%` }}
//           />
//           <div 
//             className="absolute h-full bg-red-600 transition-all duration-200"
//             style={{ width: `${progressPercentage}%` }}
//           />
//         </div>
//       )}
//     </div>
//   );
// });
//
// ReactPlayer.displayName = 'ReactPlayer';
// export default ReactPlayer;
//
// import {
//   Play,
//   Pause,
//   Database,
//   Save
// } from "lucide-react";
// import React, { useState, useEffect, forwardRef } from "react";
// import { doc, getDoc, setDoc } from 'firebase/firestore';
// import { db } from '@/lib/firebase-services/firebaseConfig'; // Make sure this path is correct
//
// // Types
// interface ReactPlayerProps {
//   url?: string;
//   courseId?: string;
//   sectionId?: string;
//   userId?: string;
//   playing?: boolean;
//   onProgress?: (progress: {
//     played: number;
//     playedSeconds: number;
//     loaded: number;
//     loadedSeconds: number;
//   }) => void;
//   onReady?: () => void;
//   onPlay?: () => void;
//   onPause?: () => void;
//   volume?: number;
//   muted?: boolean;
//   controls?: boolean;
//   width?: string | number;
//   height?: string | number;
//   config?: object;
//   [key: string]: any;
// }
//
// interface CourseProgress {
//   userId: string;
//   courseId: string;
//   currentSection: string;
//   completedSections: string[];
//   totalProgress: number;
//   lastWatchedAt: string;
//   currentVideoTime: number;
//   currentVideoUrl: string;
//   sectionProgress: {
//     [sectionId: string]: {
//       completed: boolean;
//       watchTime: number;
//       lastWatched: string;
//     };
//   };
// }
//
// // Enhanced ReactPlayer with Firebase integration
// const ReactPlayer = forwardRef<HTMLDivElement, ReactPlayerProps>(({ 
//   url,
//   courseId,
//   sectionId,
//   userId,
//   playing = false,
//   onProgress,
//   onReady,
//   onPlay,
//   onPause,
//   volume = 1,
//   muted = false,
//   controls = false,
//   width = "100%",
//   height = "100%",
//   config = {},
//   ...props 
// }, ref) => {
//   const [currentTime, setCurrentTime] = useState(0);
//   const [duration, setDuration] = useState(0);
//   const [buffered, setBuffered] = useState(0);
//   const [firebaseStatus, setFirebaseStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
//   const [saveStatus, setSaveStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
//   const [courseProgress, setCourseProgress] = useState<CourseProgress | null>(null);
//
// const loadProgress = async () => {
//   if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//   try {
//     // Load user's progress from Firebase
//     const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//     const progressSnap = await getDoc(progressRef);
//     
//     let progress: CourseProgress;
//     
//     if (progressSnap.exists()) {
//       progress = progressSnap.data() as CourseProgress;
//       
//       // Ensure sectionProgress exists and is an object
//       if (!progress.sectionProgress || typeof progress.sectionProgress !== 'object') {
//         progress.sectionProgress = {};
//       }
//       
//       // Ensure current section exists in sectionProgress
//       if (!progress.sectionProgress[sectionId]) {
//         progress.sectionProgress[sectionId] = {
//           completed: false,
//           watchTime: 0,
//           lastWatched: new Date().toISOString()
//         };
//       }
//     } else {
//       // Create initial progress data
//       progress = {
//         userId,
//         courseId,
//         currentSection: sectionId,
//         completedSections: [],
//         totalProgress: 0,
//         lastWatchedAt: new Date().toISOString(),
//         currentVideoTime: 0,
//         currentVideoUrl: url || '',
//         sectionProgress: {
//           [sectionId]: {
//             completed: false,
//             watchTime: 0,
//             lastWatched: new Date().toISOString()
//           }
//         }
//       };
//     }
//     
//     setCourseProgress(progress);
//     
//     // Safe access to watchTime with multiple fallbacks
//     const watchTime = progress.sectionProgress?.[sectionId]?.watchTime ?? 0;
//     setCurrentTime(watchTime);
//     
//   } catch (error) {
//     console.error('Error loading progress:', error);
//     setFirebaseStatus('error');
//   }
// };
//
//   const saveProgress = async (videoTime: number, completed = false) => {
//     if (!courseId || !userId || !sectionId || firebaseStatus !== 'connected' || !db) return;
//
//     try {
//       setSaveStatus('saving');
//       
//       const progressData: CourseProgress = {
//         userId,
//         courseId,
//         currentSection: sectionId,
//         completedSections: completed 
//           ? [...new Set([...(courseProgress?.completedSections || []), sectionId])] // Prevent duplicates
//           : (courseProgress?.completedSections || []),
//         totalProgress: duration > 0 ? Math.round((videoTime / duration) * 100) : 0,
//         lastWatchedAt: new Date().toISOString(),
//         currentVideoTime: videoTime,
//         currentVideoUrl: url || '',
//         sectionProgress: {
//           ...courseProgress?.sectionProgress,
//           [sectionId]: {
//             completed,
//             watchTime: videoTime,
//             lastWatched: new Date().toISOString()
//           }
//         }
//       };
//
//       // Save to Firebase
//       const progressRef = doc(db, 'courseProgress', `${userId}_${courseId}`);
//       await setDoc(progressRef, progressData, { merge: true });
//       
//       console.log('Progress saved:', progressData);
//       setCourseProgress(progressData);
//       setSaveStatus('saved');
//       
//       setTimeout(() => setSaveStatus(''), 2000);
//     } catch (error) {
//       console.error('Error saving progress:', error);
//       setSaveStatus('error');
//       setTimeout(() => setSaveStatus(''), 2000);
//     }
//   };
//
//   useEffect(() => {
//     if (firebaseStatus === 'connected' && courseId && userId && sectionId) {
//       loadProgress();
//     }
//   }, [courseId, userId, sectionId, firebaseStatus]);
//
//   // Set initial duration when URL changes
//   useEffect(() => {
//     if (url && duration === 0) {
//       // You could extract duration from video metadata here
//       // For now, using a default
//       setDuration(300); // 5 minutes default
//       onReady?.();
//     }
//   }, [url, duration, onReady]);
//
//   // Simulate video playback with Firebase integration
//   useEffect(() => {
//     if (!playing || !url || duration === 0) return;
//     
//     const interval = setInterval(() => {
//       setCurrentTime(prev => {
//         const newTime = Math.min(prev + 1, duration);
//         const progress = duration > 0 ? newTime / duration : 0;
//         
//         // Call external progress callback
//         onProgress?.({ 
//           played: progress, 
//           playedSeconds: newTime,
//           loaded: buffered,
//           loadedSeconds: buffered * duration
//         });
//         
//         // Auto-save every 10 seconds
//         if (newTime % 10 === 0 && newTime > 0) {
//           saveProgress(newTime);
//         }
//         
//         // Mark as complete if video ends
//         if (newTime >= duration && duration > 0) {
//           saveProgress(duration, true);
//           onPause?.(); // Auto-pause when complete
//         }
//         
//         return newTime;
//       });
//     }, 1000);
//     
//     return () => clearInterval(interval);
//   }, [playing, duration, onProgress, buffered, courseId, userId, sectionId, url]);
//
//   // Handle play/pause events
//   useEffect(() => {
//     if (playing) {
//       onPlay?.();
//     } else {
//       onPause?.();
//     }
//   }, [playing, onPlay, onPause]);
//
//   // Simulate buffering
//   useEffect(() => {
//     if (playing && url) {
//       const bufferInterval = setInterval(() => {
//         setBuffered(prev => Math.min(prev + 0.1, 1));
//       }, 500);
//       return () => clearInterval(bufferInterval);
//     }
//   }, [playing, url]);
//
//   const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
//   const formatTime = (seconds: number) => {
//     const mins = Math.floor(seconds / 60);
//     const secs = Math.floor(seconds % 60);
//     return `${mins}:${secs.toString().padStart(2, '0')}`;
//   };
//
//   return (
//     <div 
//       ref={ref}
//       className="relative w-full h-full bg-black rounded-lg overflow-hidden" 
//       style={{ width, height }} 
//       {...props}
//     >
//       {/* Video Content Simulation */}
//       <div className="absolute inset-0 flex items-center justify-center text-white">
//         <div className="text-center">
//           <div className="mb-4">
//             {playing ? (
//               <div className="inline-block animate-pulse">
//                 <Play className="w-16 h-16" fill="currentColor" />
//               </div>
//             ) : (
//               <Pause className="w-16 h-16 mx-auto" fill="currentColor" />
//             )}
//           </div>
//           <p className="text-lg font-medium">Enhanced Video Player</p>
//           <p className="text-sm text-gray-400 mt-2">
//             {Math.round(progressPercentage)}% complete
//           </p>
//           <div className="mt-2 text-xs text-gray-500">
//             {formatTime(currentTime)} / {formatTime(duration)}
//           </div>
//           {url && (
//             <div className="mt-4 text-xs text-gray-500 max-w-xs truncate">
//               Playing: {url.split('/').pop()}
//             </div>
//           )}
//           {courseProgress?.sectionProgress[sectionId || '']?.completed && (
//             <div className="mt-2 text-xs text-green-400">
//               ✓ Section Completed
//             </div>
//           )}
//         </div>
//       </div>
//
//       {/* Firebase Status Indicators */}
//       <div className="absolute top-4 right-4 space-y-2">
//         <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//           firebaseStatus === 'connected' ? 'bg-green-600 text-white' :
//           firebaseStatus === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-black'
//         }`}>
//           <Database className="w-3 h-3" />
//           <span className="capitalize">{firebaseStatus}</span>
//         </div>
//         
//         {saveStatus && (
//           <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
//             saveStatus === 'saved' ? 'bg-green-600 text-white' :
//             saveStatus === 'error' ? 'bg-red-600 text-white' : 'bg-blue-600 text-white'
//           }`}>
//             <Save className="w-3 h-3" />
//             <span className="capitalize">{saveStatus}</span>
//           </div>
//         )}
//       </div>
//
//       {/* Video Progress Bar */}
//       <div className="absolute bottom-0 left-0 right-0 h-2 bg-gray-800">
//         {/* Buffered progress */}
//         <div 
//           className="absolute h-full bg-gray-600 transition-all duration-200"
//           style={{ width: `${buffered * 100}%` }}
//         />
//         {/* Current progress */}
//         <div 
//           className="absolute h-full bg-red-600 transition-all duration-200"
//           style={{ width: `${progressPercentage}%` }}
//         />
//       </div>
//     </div>
//   );
// });
//
// ReactPlayer.displayName = 'ReactPlayer';
// export default ReactPlayer;
