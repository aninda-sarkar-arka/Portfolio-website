import { createRoot } from 'react-dom/client'
import './assets/fonts/fonts.css'
import './styles/index.css'
import App from './App.tsx'

// iOS only shows :active press states when a touch listener exists
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(<App />)
