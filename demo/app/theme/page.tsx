import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'

export default function ThemePage() {
  return (
    <DemoPage title="Theme" current="/theme">
      <Example title="Coming soon" items="">
        <p>Nothing here yet.</p>
      </Example>
    </DemoPage>
  )
}
