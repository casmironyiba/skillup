import { IInstructorMetrics, IRecentActivity, ITopicPerformance, IWeeklyStats } from "@/types/user"
import { useEffect, useState } from "react"

interface DashboardPayload {
  profile: any
  metrics: IInstructorMetrics
  weeklyStats: IWeeklyStats[]
  topicPerformance: ITopicPerformance[]
  recentActivity: IRecentActivity[]
}

export function useInstructorDashboardData(instructorId: string) {
  const [data, setData] = useState<DashboardPayload | null>(null)
  const [isLoading, setIsLoading] = useState(Boolean(instructorId))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!instructorId) {
      setIsLoading(false)
      return
    }
    const controller = new AbortController()

    const load = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/instructor/dashboard', {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`Failed to load dashboard (${res.status})`)
        setData(await res.json())
      } catch (err: any) {
        if (err.name === 'AbortError') return
        console.error('Error loading instructor dashboard:', err)
        setError(err.message)
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    load()
    return () => controller.abort()
  }, [instructorId])

  return {
    profile: data?.profile ?? null,
    metrics: data?.metrics ?? null,
    weeklyStats: data?.weeklyStats ?? [],
    topicPerformance: data?.topicPerformance ?? [],
    recentActivity: data?.recentActivity ?? [],
    isLoading,
    error,
  }
}
