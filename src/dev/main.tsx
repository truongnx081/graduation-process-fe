import '@fontsource-variable/roboto/wght.css'
import { createRoot } from 'react-dom/client'
import '../styles/tailwind.css'
import '../styles/main.scss'
import { UIProvider } from '@/components/ui/UIProvider'
import { Preview } from './CommonPreview'
createRoot(document.getElementById('root')!).render(<UIProvider><Preview /></UIProvider>)
