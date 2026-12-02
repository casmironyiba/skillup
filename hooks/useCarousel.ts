import { useCallback, useEffect, useState } from 'react'

interface UseCarouselProps {
  totalImages: number
  interval?: number
}

interface UseCarouselControlsProps extends UseCarouselProps {
  paused?: boolean
}

/**
 * Carousel with manual control. Auto-advance stops while `paused`, when the
 * visitor prefers reduced motion, and restarts its timer after any manual change.
 */
export function useCarouselControls({
  totalImages,
  interval = 5500,
  paused = false,
}: UseCarouselControlsProps) {
  const [index, setIndex] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (paused || reducedMotion || totalImages < 2) return
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % totalImages), interval)
    return () => clearInterval(timer)
  }, [paused, reducedMotion, totalImages, interval, index])

  const goTo = useCallback((i: number) => setIndex(((i % totalImages) + totalImages) % totalImages), [totalImages])

  return { index, goTo, reducedMotion }
}

/** Original API, kept so other pages that use it keep working. */
export const useCarousel = ({ totalImages, interval = 5000 }: UseCarouselProps) =>
  useCarouselControls({ totalImages, interval }).index
