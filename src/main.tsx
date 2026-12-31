import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { client } from './api'
import './fonts.css'
import './token.css'
import './design.css'
import './app.css'
import './stats.css'

import { App } from './App'
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
)
