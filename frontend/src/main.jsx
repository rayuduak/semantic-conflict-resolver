import React from 'react'
import ReactDOM from 'react-dom/client'
import 'reactflow/dist/style.css'
import App from './App.jsx'
import AccessGate from './components/AccessGate.jsx'
import './index.css'

// AccessGate wraps App so the dashboard never mounts — and no telemetry
// WebSocket opens — until the visitor completes the demo-access form.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AccessGate>
      <App />
    </AccessGate>
  </React.StrictMode>
)
