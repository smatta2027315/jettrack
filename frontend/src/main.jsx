// Purpose: Mount the React application with authentication and browser routing available to every page.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { AuthProvider } from './AuthContext'
import { BrowserRouter } from 'react-router-dom'

// Application providers wrap the root component so all routes share session and navigation state.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
