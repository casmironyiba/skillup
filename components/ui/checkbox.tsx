import { forwardRef } from 'react'
import * as CheckboxPrimitive from '@radix-ui/react-checkbox'

const MyCheckbox = forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ checked, onCheckedChange, ...props }, ref) => {
  return (
    <CheckboxPrimitive.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      ref={ref}
      {...props}
    >
      {/* Icon or styling can go here */}
    </CheckboxPrimitive.Root>
  )
})

MyCheckbox.displayName = 'MyCheckbox'

export default MyCheckbox

