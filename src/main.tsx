import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Workspace } from './workspace/Workspace'
import { registerOffline } from './offline'
import { WebGLUnavailable } from './wheel/render/Viewport'
import './styles/tokens.css'
import './styles/workspace.css'

class AppRecovery extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app-recovery">
        <h1>Chroma could not open this view</h1>
        <p>Reload to reopen the workspace. Saved palettes and preferences stay in this browser.</p>
        <button onClick={() => location.reload()}>Reload Chroma</button>
      </main>
    )
  }
}

createRoot(document.getElementById('root')!, {
  onCaughtError(error) {
    if (!(error instanceof WebGLUnavailable)) console.error(error)
  },
}).render(
  <StrictMode>
    <AppRecovery><Workspace /></AppRecovery>
  </StrictMode>,
)
registerOffline()
