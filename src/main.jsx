import React from 'react'
import ReactDOM from 'react-dom/client'

// El design system primero (tokens → tipografía → componentes → pantallas):
// la cascada depende del orden. No reordenar.
import './styles/style.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
