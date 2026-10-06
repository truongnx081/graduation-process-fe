import '@fontsource-variable/roboto/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UIProvider } from '@/components/ui/UIProvider'
import './styles/tailwind.css'
import './styles/main.scss'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UIProvider>
        <App />
      </UIProvider>
  </StrictMode>,
)
