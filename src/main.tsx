import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import { i18nReady } from './i18n'
import './components/style/index.css'
import './components/style/tailwind.css'

const rootElement = document.getElementById('root')

if (!rootElement) throw new Error('Root element is missing.')

const root = createRoot(rootElement)

void i18nReady.then(() => {
  root.render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  )
}).catch((error: unknown) => {
  console.error('Gagal menginisialisasi aplikasi.', error)
  rootElement.textContent = 'Aplikasi gagal dimuat. Muat ulang halaman untuk mencoba kembali.'
})
