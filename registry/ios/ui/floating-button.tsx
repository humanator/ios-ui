'use client'

import type { ComponentProps } from 'react'
import { GlassSurface } from '@/components/glass-surface'
import { cn } from '@/lib/utils'

type FloatingButtonProps = ComponentProps<'button'> & {
  'aria-label': string
  glassSource?: string | false
}

/** Place above a main element or pass the id of the HTML behind the button. */
export function FloatingButton({ glassSource, children, className, type = 'button', ...props }: FloatingButtonProps) {
  return (
    <button {...props} type={type} data-slot="floating-button" data-glass-ignore=""
      className={cn('relative isolate inline-grid size-[58px] desktop:size-[22px] desktop:after:absolute desktop:after:-inset-px desktop:min-h-0 desktop:min-w-0 desktop:text-[1rem] desktop:[&_svg]:size-3 desktop:shadow-sm min-h-11 min-w-11 shrink-0 touch-manipulation [-webkit-touch-callout:none] touch:enabled:active:[&_svg]:opacity-70 select-none place-items-center rounded-full glass [--glass:rgb(255_255_255/68%)] dark:[--glass:rgb(25_25_28/72%)] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed desktop:[--glass:rgb(255_255_255/20%)] desktop:dark:[--glass:rgb(255_255_255/14%)] desktop:enabled:active:[--glass:rgb(255_255_255/53%)] desktop:dark:enabled:active:[--glass:rgb(255_255_255/40%)] transition-[scale,box-shadow,background-color] duration-200 ease-sheet touch:motion-safe:enabled:active:scale-[1.27] desktop:motion-safe:enabled:active:scale-[1.14] enabled:active:duration-100 motion-reduce:transition-none contrast-more:border-2 [&_svg]:size-[22px]', className)}>
      <GlassSurface shape="button" source={props.disabled ? false : glassSource} />
      <span aria-hidden className="pointer-events-none inline-grid place-items-center">{children}</span>
    </button>
  )
}
