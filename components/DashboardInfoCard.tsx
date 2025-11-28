import { forwardRef } from 'react'
import {cn} from '@/lib/utils'


interface CardProps {
  user?: boolean
  visitors?: boolean
  transactions?: boolean
  className?: string
}

const DashboardInfoCard = forwardRef<HTMLDivElement, CardProps>(({ user, visitors, transactions, className }, ref) => {
  let title = ''
  let number = ''
  let percentage = ''

  if (user) {
    title = 'Total Users'
    number = '20,273'
    percentage = '15%'
  } else if (visitors) {
    title = 'Total Visitors'
    number = '50,273'
    percentage = '10%'
  } else if (transactions) {
    title = 'Total Transactions'
    number = '30'
    percentage = '5%'
  } else {
    return null
  }

  return (
    <div
      ref={ref}
      className={cn(
        'w-[90%] max-w-[250px] min-h-[120px] bg-[#192237] rounded-md p-5 flex flex-col items-center justify-around text-white',
        className
      )}
    >
      <span className="text-sm font-medium">{title}</span>
      <span className="text-2xl font-bold">{number}</span>
      <span className="text-sm">
        <span className="text-green-400 font-semibold">{percentage} </span>
        more than previous week
      </span>
    </div>
  )
})

DashboardInfoCard.displayName = 'DashboardInfoCard'
export default DashboardInfoCard
