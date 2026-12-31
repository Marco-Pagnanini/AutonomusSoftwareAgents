import { Select } from 'antd'
import { useWorkspace } from '../layout/AppLayout'
import { Page } from '../layout/WorkspaceLayout'
import { title } from '../navigation'

export function SettingsPage() {
  const { palette, setPalette, parallel, setParallel } = useWorkspace()
  return (
    <Page heading="Settings">
      <section className="cb-pane pad stack setup">
        <label>
          Palette
          <Select
            options={['mono', 'pastel', 'ocean', 'sage'].map((value) => ({ value, label: title(value) }))}
            value={palette}
            onChange={setPalette}
          />
        </label>
        <label>
          Default parallel matches
          <Select
            options={['1', '2', '4', '6', '9', '12'].map((value) => ({ value, label: value }))}
            value={parallel}
            onChange={setParallel}
          />
        </label>
      </section>
    </Page>
  )
}
