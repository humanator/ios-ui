import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'
import { PackingList } from '@demo/packing-list'
import { Toasts } from '@demo/toasts'
import { GroupedList, GroupedRow } from '@/components/ui/grouped-list'

const days = [
  ['Fri', '12', 'Train at 5 pm'],
  ['Sat', '13', 'Coast walk'],
  ['Sun', '14', 'Lunch, then home'],
]

const row = 'flex min-h-13 items-center px-4 py-2'

export default function ListsPage() {
  return (
    <DemoPage title="Lists" subtitle="On a phone, swipe a row left or right" current="/lists">
      <Example title="Packing" items="grouped-list swipe-row swipe sonner">
        <PackingList />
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

      <Example title="Toasts" items="sonner">
        <Toasts />
      </Example>
    </DemoPage>
  )
}
