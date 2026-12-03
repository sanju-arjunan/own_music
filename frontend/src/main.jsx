import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import { FavouritesProvider } from './context/FavouritesProvider.jsx'
import { PlayerProvider } from './context/PlayerProvider.jsx'
import { RecentlyPlayedProvider } from './context/RecentlyPlayedProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FavouritesProvider>
          <RecentlyPlayedProvider>
            <PlayerProvider>
              <App />
            </PlayerProvider>
          </RecentlyPlayedProvider>
        </FavouritesProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
