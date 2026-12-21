import Link from 'next/link'
import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'
import { PackingList } from '@demo/packing-list'
import { Toasts } from '@demo/toasts'
import { TripStops } from '@demo/trip-stops'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'

const days = [
  ['Fri', '12', 'Train at 5 pm'],
  ['Sat', '13', 'Coast walk'],
  ['Sun', '14', 'Lunch, then home'],
]

const row = 'flex min-h-13 items-center px-4 py-2'

export default function ListsPage() {
  return (
    <DemoPage title="Lists" subtitle="On a phone, swipe a row left or right">
      <Example title="Packing" items="grouped-list swipe-row swipe sonner context-menu">
        <PackingList />
      </Example>

      <Example title="Context menus" items="context-menu">
        <p className="text-sm text-muted-foreground">
          <span className="desktop:hidden">Hold a row or button, then slide to an action or let go and tap it.</span>
          <span className="hidden desktop:inline">Right-click a row or button, or press Shift+F10.</span>
        </p>
        <TripStops />
      </Example>

      <Example title="Plain rows" items="grouped-list">
        <GroupedList>
          <GroupedRow className={row}>Toothbrush</GroupedRow>
          <GroupedRow className={row}>
            A warm jacket, a hat and gloves, in case the evenings turn out colder than the forecast says
          </GroupedRow>
          <GroupedRow className={row}>Sunglasses</GroupedRow>
        </GroupedList>
      </Example>

      <Example title="Inset dividers" items="grouped-list">
        <GroupedList>
          {days.map(([day, date, plan]) => (
            <GroupedRow key={day} inset className={`${row} gap-3.5`}>
              <span className="w-[min(2.875rem,58px)] shrink-0 text-center text-[0.8125rem]/[1.125rem] text-muted-foreground">
                {day} <b className="block text-[1.0625rem]/[1.375rem] font-semibold text-foreground">{date}</b>
              </span>
              {plan}
            </GroupedRow>
          ))}
        </GroupedList>
      </Example>

      <div className="desktop:hidden">
        <Example title="Tab bar glass" items="tab-bar">
          <p className="text-sm text-muted-foreground">Scroll the itinerary behind the bar to see the glass bend the rows.</p>
          <ul data-testid="glass-itinerary" className="overflow-hidden rounded-group font-semibold text-white">
            {['Harbour ferry', 'Coastal walk', 'Lunch at the pier', 'Gallery visit', 'Market square', 'Train home'].map((stop, i) => (
              <li key={stop} className="flex h-12 items-center gap-4 px-4 odd:bg-[#0063b7] even:bg-[#a84904]">
                <span className="tabular-nums">{9 + i}:00</span>{stop}
              </li>
            ))}
          </ul>
        </Example>
      </div>

      <Link href="/stack" className="mt-4 block text-primary underline">Browse stop details</Link>
      <Link href="/refresh" className="mt-4 block text-primary underline">Pull to refresh</Link>
      <Link href="/search" className="mt-4 block text-primary underline">Search stops</Link>
      <Link href="/stress" className="mt-4 block text-primary underline-offset-4 hover:underline">Run the glass stress test →</Link>

      <Example title="Toasts" items="sonner">
        <Toasts />
      </Example>
    </DemoPage>
  )
}
