import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  [
    "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-xs/relaxed font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 desktop:border-0 desktop:rounded-[6px] desktop:font-normal desktop:text-[0.8125rem]/4 desktop:active:shadow-[inset_0_0_0_100px_light-dark(#0000001a,#ffffff1a)] desktop:transition-none touch:active:opacity-60 touch:active:duration-0 motion-reduce:transition-none disabled:pointer-events-none desktop:disabled:opacity-50",
    "touch:rounded-full touch:max-w-full touch:whitespace-normal touch:font-normal",
    "touch:disabled:bg-[rgb(118_118_128/16%)] touch:disabled:text-[rgb(60_60_67/22%)] touch:dark:disabled:bg-[rgb(118_118_128/32%)] touch:dark:disabled:text-[rgb(235_235_245/22%)]",
    "aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: "desktop:indent-[0.375px] desktop:disabled:opacity-100 desktop:disabled:bg-primary/70 desktop:disabled:text-primary-foreground/50 bg-primary text-primary-foreground touch:hover:bg-primary/80",
        outline:
          "desktop:bg-(--mac-button) desktop:text-(--mac-label) border-border touch:hover:bg-input/50 touch:hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:bg-input/30",
        secondary:
          "desktop:bg-(--mac-button) desktop:text-(--mac-label) bg-secondary touch:bg-[rgb(118_118_128/16%)] touch:dark:bg-[rgb(118_118_128/32%)] text-secondary-foreground touch:text-primary touch:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "desktop:active:shadow-none desktop:active:text-(--mac-label) desktop:indent-[0.5px] desktop:text-black/50 desktop:dark:text-white/55 touch:hover:bg-muted touch:hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground touch:dark:hover:bg-muted/50",
        destructive:
          "desktop:indent-[0.5px] desktop:bg-(--mac-button) desktop:text-(--mac-label) border-border text-destructive touch:hover:bg-destructive/5 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 touch:dark:hover:bg-destructive/10 dark:focus-visible:ring-destructive/40",
        link: "desktop:active:shadow-none desktop:active:brightness-80 desktop:dark:active:brightness-125 desktop:text-[color:var(--tint,light-dark(#0068da,#419cff))] text-primary underline-offset-4 touch:hover:underline",
      },
      size: {
        default:
          "h-auto min-h-[3.125rem] gap-1.5 px-5 text-[1.0625rem]/[1.375rem] desktop:min-h-0 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-4 desktop:h-6 desktop:gap-1 desktop:px-3 desktop:text-[0.8125rem]/[1rem] desktop:has-data-[icon=inline-end]:pr-1.5 desktop:has-data-[icon=inline-start]:pl-1.5 desktop:[&_svg:not([class*='size-'])]:size-3.5",
        xs: "desktop:h-[13px] desktop:rounded-[4px] desktop:px-2 desktop:text-[0.5625rem]/3 h-5 gap-1 rounded-sm px-2 text-[0.625rem] touch:h-auto touch:min-h-[1.75rem] touch:px-[0.625rem] touch:text-[0.9375rem]/[1.25rem] has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-2.5",
        sm: "h-auto min-h-[2.125rem] gap-1 px-3.5 text-[0.9375rem]/[1.25rem] desktop:min-h-0 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-4 desktop:h-5 desktop:rounded-[5px] desktop:px-2.5 desktop:text-[0.6875rem]/[0.875rem] desktop:has-data-[icon=inline-end]:pr-1.5 desktop:has-data-[icon=inline-start]:pl-1.5 desktop:[&_svg:not([class*='size-'])]:size-3",
        lg: "h-auto min-h-[3.125rem] gap-2 px-5 text-[1.0625rem]/[1.375rem] desktop:min-h-0 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4 [&_svg:not([class*='size-'])]:size-5 desktop:h-7 desktop:rounded-full desktop:gap-1 desktop:px-3.5 desktop:text-[0.8125rem]/[1rem] desktop:has-data-[icon=inline-end]:pr-2 desktop:has-data-[icon=inline-start]:pl-2 desktop:[&_svg:not([class*='size-'])]:size-4",
        icon: "size-11 [&_svg:not([class*='size-'])]:size-5 desktop:h-6 desktop:w-[32.5px] desktop:[&_svg:not([class*='size-'])]:size-3.5",
        "icon-xs": "size-5 touch:size-7 rounded-sm [&_svg:not([class*='size-'])]:size-2.5",
        "icon-sm": "size-[2.125rem] [&_svg:not([class*='size-'])]:size-4 desktop:size-5 desktop:[&_svg:not([class*='size-'])]:size-3",
        "icon-lg": "size-[3.125rem] [&_svg:not([class*='size-'])]:size-5 desktop:size-7 desktop:[&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
