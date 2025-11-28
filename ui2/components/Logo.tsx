import React, { forwardRef } from 'react'
import SiteInfo from '@/ui/components/siteInfo/SiteInfo'
import styled from 'styled-components'
import Icon from '@/public/icons/logo.svg'
import Image from 'next/image'
import mq from '@/lib/utilities/mediaQueries'
import boxProperty from '@/lib/utilities/boxProperty'
import remsize from '@/lib/utilities/remsize'
import displayFlex from '@/lib/utilities/displayFlex'

type Props = {
  width?: string | number
  height?: string | number
  className?: string
  style?: React.CSSProperties
}

// --- LogoIcon with forwardRef
export const LogoIcon = forwardRef<HTMLDivElement, Props>(
  ({ width, height, className, style }, ref) => {
    return (
      <Wrapper
        ref={ref}
        className={className}
        style={{ width, height, ...style }}
      >
        <Image src={Icon} alt='logo' />
      </Wrapper>
    )
  },
)
LogoIcon.displayName = 'LogoIcon'

// --- Logo with forwardRef
const Logo = forwardRef<HTMLDivElement, Props>(
  ({ width, height, className, style }, ref) => {
    return (
      <Container
        ref={ref}
        className={className}
        style={{ width, height, ...style }}
      >
        <Image src={Icon} alt='logo' />
        <span>{SiteInfo.name}</span>
      </Container>
    )
  },
)
Logo.displayName = 'Logo'

export default Logo

const Container = styled.div`
  ${mq('mobileS')(`
  display:none;

  span {
    font-weight: bold;
  }
`)}

  ${mq('tablet')(`
  display:flex;
  ${displayFlex('space-between','center','row nowrap') }
  gap:5px;
    img {
      width:40%;
      height:100%;
      }
`)}
`

const Wrapper = styled.div`
`
