import { DemoPage } from '@demo/demo-page'
import { Example } from '@demo/example'

export default function ListsPage() {
  return (
    <DemoPage title="Lists" current="/lists">
      <Example title="Coming soon" items="">
        <p>Nothing here yet.</p>
      </Example>
    </DemoPage>
  )
}
