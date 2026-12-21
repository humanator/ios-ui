import { DatePicker } from '@/components/ui/date-picker'
import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'
import { TripForm } from '@demo/trip-form'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

const panel = 'rounded-group bg-card p-4'

export default function FormsPage() {
  return (
    <DemoPage title="Forms">
      <Example title="Form sheet" items="form-sheet">
        <TripForm />
      </Example>

      <Example title="Dialog" items="dialog">
        <Dialog disablePointerDismissal>
          <DialogTrigger render={<Button variant="outline" className="self-start" />}>Open dialog</DialogTrigger>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Delete this list?</DialogTitle>
              <DialogDescription>The four items on it are deleted too.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose render={<Button variant="outline" className="touch:border-transparent touch:bg-secondary" />}>Keep it</DialogClose>
              <DialogClose render={<Button variant="destructive" className="touch:border-transparent touch:bg-secondary" />}>Delete</DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Example>

      <Example title="Field" items="field label input">
        <FieldGroup inset>
          <Field orientation="responsive">
            <FieldLabel htmlFor="city">City</FieldLabel>
            <Input id="city" placeholder="Where to?" />
          </Field>
          <Field orientation="responsive">
            <FieldLabel htmlFor="nights">Nights</FieldLabel>
            <Input id="nights" aria-describedby="nights-help" inputMode="numeric" defaultValue="2" />
            <FieldDescription id="nights-help">Count the nights, not the days.</FieldDescription>
          </Field>
          <Field orientation="responsive" data-disabled="true">
            <FieldLabel htmlFor="booking">Booking number</FieldLabel>
            <Input id="booking" disabled defaultValue="Not booked yet" />
          </Field>
          <Field orientation="responsive" data-invalid="true">
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" aria-describedby="email-error" aria-invalid defaultValue="not an address" />
            <FieldError id="email-error">Enter an email address</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="arrival">
              Anything the hotel should know before you arrive, such as an allergy or a late check-in
            </FieldLabel>
            <Input id="arrival" />
          </Field>
        </FieldGroup>
      </Example>

      <Example title="Field layouts" items="field checkbox">
        <div className={panel}>
          <FieldSet>
            <FieldLegend>Reminders</FieldLegend>
            <FieldGroup>
              <Field orientation="horizontal">
                <Checkbox id="evening" />
                <FieldContent>
                  <FieldLabel htmlFor="evening">The evening before</FieldLabel>
                  <FieldDescription>With the weather, and anything still left to pack.</FieldDescription>
                </FieldContent>
              </Field>
              <FieldSeparator />
              <Field orientation="responsive">
                <FieldLabel htmlFor="reminder-email">Send to</FieldLabel>
                <Input id="reminder-email" type="email" placeholder="name@example.com" />
              </Field>
            </FieldGroup>
          </FieldSet>
        </div>
      </Example>

      <Example title="Textarea" items="textarea">
        <div className="flex flex-col gap-4 rounded-group bg-card p-4 touch:gap-0 touch:[&>*:not(:last-child)]:shadow-[inset_0_-1px_var(--border)] touch:py-0">
          <Textarea aria-label="Notes" placeholder="Grows as you type" />
          <Textarea aria-label="Locked notes" disabled defaultValue="Disabled" />
          <Textarea aria-label="Short notes" aria-invalid defaultValue="Invalid" />
        </div>
      </Example>

      <Example title="Select" items="native-select label">
        <div className="flex flex-col gap-2 desktop:rounded-group desktop:bg-card desktop:p-4">
          <Label htmlFor="transport" className="touch:px-5 touch:font-medium touch:text-muted-foreground">Transport</Label>
          <div className="flex flex-col gap-4 touch:gap-0 touch:rounded-group touch:bg-card touch:px-5 touch:divide-y touch:divide-border touch:[&>div]:flex touch:[&>div]:items-center touch:[&>div]:py-2.5 touch:**:data-[slot=native-select]:ps-3">
            <div>
              <NativeSelect id="transport">
                <option>Train</option>
                <option>Car</option>
                <option>Plane</option>
              </NativeSelect>
            </div>
            <div>
              <NativeSelect aria-label="Seat" disabled>
                <option>Disabled</option>
              </NativeSelect>
            </div>
          </div>
        </div>
      </Example>
      <Example title="Date and time" items="date-picker">
        <div id="dates" className="touch:text-[1.0625rem] scroll-mt-28 divide-y divide-border rounded-group bg-card px-5">
          <label className="flex flex-wrap items-center justify-between gap-1 py-[15px]">
            Date
            <DatePicker name="date" min="2028-02-01" max="2028-02-29" defaultValue="2028-02-29" />
          </label>
          <label className="flex flex-wrap items-center justify-between gap-1 py-[15px]">
            Time
            <DatePicker type="time" name="time" defaultValue="17:30" />
          </label>
          <label className="flex flex-wrap items-center justify-between gap-1 py-[15px]">
            Departure
            <DatePicker type="datetime-local" name="departure" defaultValue="2028-02-29T17:30" />
          </label>
        </div>
      </Example>
      <Example title="Glass surfaces" items="floating-button glass-surface">
        <a className="py-3 underline" href="../glass/">Try floating buttons, sheets and alerts</a>
      </Example>
    </DemoPage>
  )
}
