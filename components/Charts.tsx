'use client';
import React from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const chartsData = [

  {
    name: 'Sun',
    views: 4000,
    clicks: 3000,
    amt: 2400,
  },
  {
    name: 'Mon',
    views: 3000,
    clicks: 2798,
    amt: 2210,
  },
  {
    name: 'Tue',
    views: 2000,
    clicks: 9800,
    amt: 2290,
  },
  {
    name: 'Wed',
    views: 2780,
    clicks: 3908,
    amt: 2000,
  },
  {
    name: 'Thur',
    views: 1890,
    clicks: 4800,
    amt: 2181,
  },
  {
    name: 'Fri',
    views: 2390,
    clicks: 3800,
    amt: 2500,
  },
  {
    name: 'Sat',
    views: 3490,
    clicks: 4300,
    amt: 2100,
  },
];

function Charts() {
  return (
    <div className='w-full h-full p-1 bg-inherit flex justify-start items-start flex-col flex-nowrap text-[0.6rem] md:text-[1rem]  laptop:p-[20px] laptop:rounded-md'>
      <h2 className='text-[0.8rem] mt-[20px] md:text-[1rem] font-extralight mb-[20px] '>Weekly Recaps</h2>
      <div className='w-full h-[80%] ' >
        <ResponsiveContainer width="100%" height="100%" className=''>

          <LineChart
            className='w-full h-full bg-primary-200 z-[1] '
            width={500}
            height={300}
            data={chartsData}
            margin={{
              top: 5,
              right: 10,
              left: 20,
              bottom: 0,
            }}
          >
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip contentStyle={{ background: "#151c2c", border: 'none' }} />
            <Legend />
            <Line type="monotone" dataKey='Mon' stroke="#8884d8" activeDot={{ r: 8 }} />
            <Line type="monotone" dataKey="views" stroke="#8884d8" activeDot={{ r: 8 }} />
            <Line type="monotone" dataKey="clicks" stroke="#82ca9d" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
export { chartsData, Charts }
