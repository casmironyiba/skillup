import { ITopicPerformance, IWeeklyStats } from '@/types/user'
import { Star } from 'lucide-react'
import React, { FC } from 'react'
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

interface ChartsProps {
  weeklyStats: IWeeklyStats[]
  topicPerformance: ITopicPerformance[]
}
const WeeklyPerformanceCharts: FC<ChartsProps> = ({ weeklyStats, topicPerformance }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Weekly Performance</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyStats}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#10B981"
                fillOpacity={1}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Topic Performance</h3>
        <div className="space-y-4">
          {topicPerformance.map((topic, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-900">{topic.topic}</span>
                <div className="flex items-center gap-2">
                  <Star size={14} className="text-yellow-400 fill-current" />
                  <span className="text-sm font-medium">{topic.satisfaction}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${topic.completion}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-600 min-w-[3rem]">
                  {topic.completion}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>

  )
}

export default WeeklyPerformanceCharts
