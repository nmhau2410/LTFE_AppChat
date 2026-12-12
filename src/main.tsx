import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './store'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './index.css'
import App from '@/App'
import { applyStoredTheme } from '@/hooks/useTheme'
import { applyStoredFontSize } from '@/hooks/useFontSize'

applyStoredTheme()
applyStoredFontSize()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
      <Provider store={store}>
    <App />
      </Provider>
  </StrictMode>,
)
