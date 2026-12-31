import { useNavigate } from 'react-router-dom'
import { Brand, useWorkspace } from '../layout/AppLayout'
import { dashboardPath } from '../navigation'
import { Launch } from '../ui/composite/Launch'

export function LaunchPage() {
  const workspace = useWorkspace()
  const navigate = useNavigate()
  return (
    <Launch
      data={workspace.data}
      versions={Array.from(workspace.versions.values())}
      selected={workspace.agentId}
      brand={<Brand {...workspace} />}
      choose={(id) => {
        workspace.selectAgent(id)
        navigate(dashboardPath(id))
      }}
      manage={() => navigate('/agents')}
    />
  )
}
