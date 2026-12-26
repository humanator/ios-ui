import Link from 'next/link'
import { Add01Icon, Delete02Icon, SourceCodeIcon, Tick02Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { GlassControls } from '@demo/glass-controls'
import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'

const variants = [
  ['default', 'Primary'],
  ['outline', 'Outline'],
  ['secondary', 'Secondary'],
  ['ghost', 'Ghost'],
  ['destructive', 'Destructive'],
  ['link', 'Link'],
] as const

const sizes = [
  ['xs', 'Extra small'],
  ['sm', 'Small'],
  ['lg', 'Large'],
] as const

const iconSizes = [
  ['icon-xs', 'Extra small'],
  ['icon-sm', 'Small'],
  ['icon', 'Default'],
  ['icon-lg', 'Large'],
] as const

const row = 'flex flex-wrap items-center gap-3'
const panel = 'rounded-group bg-card p-4'

export default function ControlsPage() {
  return (
    <DemoPage
      title="Controls"
      action={
        <a
          href="https://github.com/humanator/ios-ui"
          aria-label="Source code"
          className={buttonVariants({ variant: 'secondary', size: 'icon' })}
        >
          <HugeiconsIcon icon={SourceCodeIcon} strokeWidth={2} />
        </a>
      }
    >
      <Example title="Button" items="button">
        <div className={row}>
          {variants.map(([variant, label]) => (
            <Button key={variant} variant={variant} data-testid={`button-${variant}`}>
              {label}
            </Button>
          ))}
        </div>
        <div className={row}>
          {sizes.map(([size, label]) => (
            <Button key={size} size={size} data-testid={`button-${size}`}>
              {label}
            </Button>
          ))}
        </div>
        <div className={row}>
          {iconSizes.map(([size, label]) => (
            <Button key={size} size={size} variant="secondary" aria-label={`Add, ${label.toLowerCase()}`} data-testid={`button-${size}`}>
              <HugeiconsIcon icon={Add01Icon} strokeWidth={2} />
            </Button>
          ))}
        </div>
        <div className={row}>
          <Button>
            <HugeiconsIcon icon={Add01Icon} strokeWidth={2} data-icon="inline-start" />
            Add item
          </Button>
          <Button variant="destructive">
            Remove
            <HugeiconsIcon icon={Delete02Icon} strokeWidth={2} data-icon="inline-end" />
          </Button>
        </div>
        <div className={row}>
          <Button disabled data-testid="button-disabled">
            Disabled
          </Button>
          <Button variant="outline" aria-invalid>
            Invalid
          </Button>
        </div>
        <Button size="lg" className="w-full">
          Add everything to the list
        </Button>
      </Example>

      <div id="glass-controls" className="scroll-mt-24">
        <Example title="Glass controls" items="switch slider stepper segmented-control glass-lens">
          <GlassControls />
        </Example>
      </div>

      <Example title="Badge" items="badge">
        <GroupedList>
          <GroupedRow className="flex min-h-13 items-center justify-between px-5 text-[1.0625rem]">
            Packing <Badge data-testid="badge-default">4</Badge>
          </GroupedRow>
          <GroupedRow className="flex min-h-13 items-center justify-between px-5 text-[1.0625rem]">
            Status <Badge>Packed</Badge>
          </GroupedRow>
        </GroupedList>
        <div className={row}>
          {variants.slice(1).map(([variant, label]) => (
            <Badge key={variant} variant={variant} data-testid={`badge-${variant}`}>
              {label}
            </Badge>
          ))}
          <Badge variant="secondary">
            <HugeiconsIcon icon={Tick02Icon} strokeWidth={2} data-icon="inline-start" />
            Packed
          </Badge>
        </div>
      </Example>

      <Example title="Checkbox" items="checkbox">
        <div className={panel}>
          <Label className="min-h-tap">
            <Checkbox data-testid="checkbox" />
            Window seat
          </Label>
          <Label className="min-h-tap">
            <Checkbox defaultChecked />
            Breakfast
          </Label>
          <Label className="min-h-tap">
            <Checkbox disabled />
            Unavailable
          </Label>
          <Label className="min-h-tap">
            <Checkbox aria-invalid />
            Accept the conditions
          </Label>
          <Label className="min-h-tap leading-snug">
            <Checkbox />
            Send a reminder the evening before, with the weather and anything still left to pack
          </Label>
        </div>
      </Example>

      <Example title="Card" items="card">
        <Card>
          <CardHeader>
            <CardTitle>Weekend bag</CardTitle>
            <CardDescription>Two nights, one carry-on</CardDescription>
            <CardAction>
              <Badge variant="secondary">4 items</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            Passport, charger, headphones and an umbrella. Leave room for anything picked up along the way, and weigh the bag
            before leaving.
          </CardContent>
          <CardFooter className="border-t">
            <Button variant="outline">Open</Button>
          </CardFooter>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle>Day bag</CardTitle>
            <CardDescription>The small size, with tighter padding</CardDescription>
          </CardHeader>
          <CardContent>Water, snacks and a book.</CardContent>
        </Card>
      </Example>

      <Example title="Collapsible" items="collapsible">
        <Collapsible>
          <CollapsibleTrigger>More details</CollapsibleTrigger>
          <CollapsibleContent data-testid="collapsible-content">
            <p>Liquids go in a clear bag, in containers of up to 100 ml.</p>
          </CollapsibleContent>
        </Collapsible>
      </Example>

      <Example title="Separator" items="separator">
        <div className={panel}>
          Above
          <Separator className="my-3" data-testid="separator" />
          Below
          <div className="mt-4 flex h-6 items-center gap-3">
            Left
            <Separator orientation="vertical" />
            Right
          </div>
        </div>
      </Example>
      <Example title="Sample apps" items="menu toolbar page-control">
        <Link href="/examples" className="rounded-group bg-card p-4 text-primary">Mail, Files and Photos ›</Link>
      </Example>
    </DemoPage>
  )
}
