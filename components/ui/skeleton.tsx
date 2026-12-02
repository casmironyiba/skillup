import { cn } from '@/lib/utils'

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-md bg-gray-700 motion-reduce:animate-none', className)}
      {...props}
    />
  )
}

export { Skeleton }
