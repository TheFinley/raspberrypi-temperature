import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/variables.css'
import '../styles/core.css'
import '../styles/components.css'
import './rooms.css'
import RoomsApp from './RoomsApp.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RoomsApp />
  </StrictMode>,
)
