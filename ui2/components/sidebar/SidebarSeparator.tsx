import React from 'react'
import styled from 'styled-components'
import Separator from '@/ui/components/Separator'
import Themes from '@/lib/utilities/themes'

const SidebarSeparator = React.forwardRef<
  React.ElementRef<typeof Separator>,
  React.ComponentProps<typeof Separator>
>(({ className, ...props }, ref) => {
  return (
    <Container>
      <Separator
        ref={ref}
        data-sidebar='separator'
        className={className}
        {...props}
      />
    </Container>
  )
})
SidebarSeparator.displayName = 'SidebarSeparator'

export default SidebarSeparator

const Container = styled(Separator)`
  margin-left: 0.5rem;
  margin-right: 0.5rem;
  width: auto;
  background-color: ${Themes.$white};
`
