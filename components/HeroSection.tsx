import React from 'react'
import HeroText from './ui/heroText'
import HeroEnroll from './ui/heroEnroll'
import HeroImageSlider from './ui/heroImagesSlider'

export default function Hero() {
  return (
    <div className='sm:w-full sm:h-full md:w-[100%] m-auto bg-customgreys-primarybg flex justify-between items-center flex-row flex-nowrap rounded-lg text-[.8rem]'>
      <div className='sm:w-[48%] sm:h-full sm:p-2.5 sm:bg-inherit flex sm:justify-between sm:items-center sm:flex-row sm:flex-nowrap sm:gap-5 rounded-l-[10px] rounded-tr-none rounded-br-none md:justify-between md:items-center md:flex-col md:flex-nowrap '>
        <HeroText />
        <HeroEnroll />
      </div>
      <div className='w-[50%] h-full rounded-tr-[10px] rounded-br-[10px] rounded-tl-none rounded-bl-none '>
        <HeroImageSlider />
      </div>
    </div>
  )
};

