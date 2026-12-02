import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query'
import { toast } from 'sonner'
import type { IChapterProgress, ICourse, ITransaction, IUserProgress } from '@/types/user'
import type { SettingsValues } from '@/lib/validations/settings'

/* -------------------------------------------------------------------------- */
/*  Base query                                                                */
/*                                                                            */
/*  The app's own API routes live under /api and identify the user from the   */
/*  session cookie, which the browser sends by itself. There is no token and  */
/*  no Authorization header, and no id of the signed-in user is sent: the     */
/*  server reads it from the session.                                         */
/* -------------------------------------------------------------------------- */

const rawBaseQuery = fetchBaseQuery({ baseUrl: '/api' }) // created once, not on every request

const baseQueryWithToasts: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  const result = await rawBaseQuery(args, api, extraOptions)

  if (result.error) {
    const body = result.error.data as { message?: string; error?: string } | undefined
    const status = result.error.status

    // 401 is handled by the auth guard (it redirects to sign-in), so it doesn't need a toast
    if (status !== 401) {
      toast.error(
        body?.message ||
          body?.error ||
          (typeof status === 'number' ? `Request failed (${status})` : 'Network error. Please try again.')
      )
    }
  } else {
    const method = typeof args === 'string' ? 'GET' : args.method ?? 'GET'
    const message = (result.data as { message?: string } | null | undefined)?.message
    if (method !== 'GET' && message) toast.success(message)
  }

  return result
}

/* -------------------------------------------------------------------------- */
/*  Types                                                                     */
/* -------------------------------------------------------------------------- */

// The fields an instructor may change (the API validates them again on the server)
export type CourseUpdate = Partial<
  Pick<ICourse, 'title' | 'description' | 'category' | 'level' | 'price' | 'image' | 'videoUrl' | 'chapters'>
>

export type NewCourse = CourseUpdate & { title: string }

/* -------------------------------------------------------------------------- */
/*  API                                                                       */
/*                                                                            */
/*  Routes marked ASSUMED are not in the code I have seen: check the path and */
/*  the response key against your route files.                                */
/* -------------------------------------------------------------------------- */

export const api = createApi({
  baseQuery: baseQueryWithToasts,
  reducerPath: 'api',
  tagTypes: ['Courses', 'EnrolledCourses', 'Settings', 'Transactions', 'UserCourseProgress'],
  endpoints: (build) => ({
    /* ------------------------------ settings ------------------------------ */
    getSettings: build.query<Partial<SettingsValues>, void>({
      query: () => 'settings',
      transformResponse: (res: { settings?: Partial<SettingsValues> }) => res.settings ?? {},
      providesTags: ['Settings'],
    }),

    updateSettings: build.mutation<{ ok: boolean }, SettingsValues>({
      query: (body) => ({ url: 'settings', method: 'PATCH', body }),
      invalidatesTags: ['Settings'],
    }),

    /* ------------------------------- courses ------------------------------- */
    // ASSUMED: GET /api/courses?category= -> { courses }
    getCourses: build.query<ICourse[], { category?: string } | void>({
      query: (arg) => ({ url: 'courses', params: arg ? { category: arg.category } : undefined }),
      transformResponse: (res: { courses: ICourse[] }) => res.courses,
      providesTags: (courses) => [
        { type: 'Courses', id: 'LIST' },
        ...(courses ?? []).map((c) => ({ type: 'Courses' as const, id: c.id })),
      ],
    }),

    // ASSUMED: GET /api/courses/:id -> { course }
    getCourse: build.query<ICourse, string>({
      query: (id) => `courses/${id}`,
      transformResponse: (res: { course: ICourse }) => res.course,
      providesTags: (_result, _error, id) => [{ type: 'Courses', id }],
    }),

    // ASSUMED: POST /api/instructor/courses -> { course }. The instructor comes from the session.
    createCourse: build.mutation<ICourse, NewCourse>({
      query: (body) => ({ url: 'instructor/courses', method: 'POST', body }),
      transformResponse: (res: { course: ICourse }) => res.course,
      invalidatesTags: [{ type: 'Courses', id: 'LIST' }],
    }),

    // PATCH /api/instructor/courses/:id -> { course }  (the route EditCourse already uses)
    updateCourse: build.mutation<ICourse, { courseId: string; updates: CourseUpdate }>({
      query: ({ courseId, updates }) => ({
        url: `instructor/courses/${courseId}`,
        method: 'PATCH',
        body: updates,
      }),
      transformResponse: (res: { course: ICourse }) => res.course,
      invalidatesTags: (_result, _error, { courseId }) => [
        { type: 'Courses', id: courseId },
        { type: 'Courses', id: 'LIST' },
      ],
    }),

    // ASSUMED: DELETE /api/instructor/courses/:id
    deleteCourse: build.mutation<{ message?: string }, string>({
      query: (courseId) => ({ url: `instructor/courses/${courseId}`, method: 'DELETE' }),
      invalidatesTags: (_result, _error, courseId) => [
        { type: 'Courses', id: courseId },
        { type: 'Courses', id: 'LIST' },
      ],
    }),

    /* ----------------------------- transactions ----------------------------- */
    // ASSUMED: GET /api/transactions -> { transactions } (the signed-in user's own)
    getTransactions: build.query<ITransaction[], void>({
      query: () => 'transactions',
      transformResponse: (res: { transactions: ITransaction[] }) => res.transactions,
      providesTags: ['Transactions'],
    }),

    // ASSUMED: POST /api/stripe/checkout -> { url }. The server looks up the price itself; the
    // browser sends only the course id. Transactions are recorded by the server (webhook), not here.
    createCheckoutSession: build.mutation<{ url: string }, { courseId: string }>({
      query: (body) => ({ url: 'stripe/checkout', method: 'POST', body }),
    }),

    /* ------------------------------ learning ------------------------------- */
    // ASSUMED: GET /api/courses/enrolled -> { courses }
    getUserEnrolledCourses: build.query<ICourse[], void>({
      query: () => 'courses/enrolled',
      transformResponse: (res: { courses: ICourse[] }) => res.courses,
      providesTags: ['EnrolledCourses', 'UserCourseProgress'],
    }),

    // GET /api/courses/:id/progress -> { progress }
    getUserCourseProgress: build.query<IUserProgress, string>({
      query: (courseId) => `courses/${courseId}/progress`,
      transformResponse: (res: { progress?: IUserProgress | null }) => res.progress ?? { chapters: [] },
      providesTags: (_result, _error, courseId) => [{ type: 'UserCourseProgress', id: courseId }],
    }),

    // PUT /api/courses/:id/progress  body: { chapters }
    updateUserCourseProgress: build.mutation<
      { ok?: boolean },
      { courseId: string; chapters: IChapterProgress[] }
    >({
      query: ({ courseId, chapters }) => ({
        url: `courses/${courseId}/progress`,
        method: 'PUT',
        body: { chapters },
      }),
      invalidatesTags: (_result, _error, { courseId }) => [{ type: 'UserCourseProgress', id: courseId }],
      // Show the change at once; put it back if the server refuses
      async onQueryStarted({ courseId, chapters }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          api.util.updateQueryData('getUserCourseProgress', courseId, (draft) => {
            draft.chapters = chapters
          })
        )
        try {
          await queryFulfilled
        } catch {
          patch.undo()
        }
      },
    }),
  }),
})

export const {
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  useGetCoursesQuery,
  useGetCourseQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useDeleteCourseMutation,
  useGetTransactionsQuery,
  useCreateCheckoutSessionMutation,
  useGetUserEnrolledCoursesQuery,
  useGetUserCourseProgressQuery,
  useUpdateUserCourseProgressMutation,
} = api

