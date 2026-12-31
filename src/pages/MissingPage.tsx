import { Link } from 'react-router-dom'
import { Page } from '../layout/WorkspaceLayout'

export function MissingPage({ heading = 'Page not found', back = '/' }: { heading?: string; back?: string }) {
  return (
    <Page heading={heading}>
      <section className="cb-pane pad">
        <Link to={back}>Go back to ASA</Link>
      </section>
    </Page>
  )
}
