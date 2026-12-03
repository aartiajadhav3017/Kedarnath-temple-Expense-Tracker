import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { createTheme, CssBaseline, ThemeProvider } from '@mui/material'
import { AppContext } from './hooks/context.js'
import { api } from './services/api.js'
import { rupee, translator } from './utils/locale.js'
import Router from './routes/router.jsx'
import './style.css'

const theme = createTheme({
  palette: { primary: { main: '#ff7900', dark: '#a33e00', contrastText: '#2c201b' }, background: { default: '#fffaf6', paper: '#ffffff' }, text: { primary: '#2c201b', secondary: '#67584e' }, divider: '#efdfd3' },
  shape: { borderRadius: 14 },
  typography: { fontFamily: 'Inter, Nirmala UI, Noto Sans Devanagari, system-ui, sans-serif', h4: { fontWeight: 800 }, h5: { fontWeight: 800 }, h6: { fontWeight: 750 }, button: { fontWeight: 700, textTransform: 'none' } },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ ownerState, theme }) => ({
          borderRadius: 10,
          ...((!ownerState.color || ownerState.color === 'primary') && ownerState.variant !== 'contained' && { color: theme.palette.primary.dark })
        }),
        containedPrimary: {
          backgroundImage: 'linear-gradient(120deg, #ff9b32, #ff7900)',
          '&:hover': { backgroundImage: 'linear-gradient(120deg, #ff9020, #f06b00)' },
          '&.Mui-disabled': { backgroundImage: 'none' }
        }
      }
    },
    MuiCard: {
      styleOverrides: { root: { boxShadow: '0 6px 20px #62350f08' } }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#fff',
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#a33e00' }
        }
      }
    },
    MuiInputLabel: {
      styleOverrides: { root: { '&.Mui-focused': { color: '#a33e00' } } }
    },
    MuiTableCell: {
      styleOverrides: {
        head: { color: '#674530' },
        sizeSmall: { paddingTop: 10, paddingBottom: 10 }
      }
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 18 } }
    }
  }
})
function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('temple-language') === 'mr' ? 'mr' : 'en')
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!sessionStorage.getItem('temple-token'))
  const [temple, setTemple] = useState(null)
  const t = translator(lang)
  const logout = () => { sessionStorage.removeItem('temple-token'); setUser(null); setTemple(null) }
  function authenticate(data) { sessionStorage.setItem('temple-token', data.token); setUser(data.user) }
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = translator(lang)('app')
    localStorage.setItem('temple-language', lang)
  }, [lang])
  useEffect(() => {
    window.addEventListener('temple-signout', logout)
    if (sessionStorage.getItem('temple-token')) api.get('/auth/me').then(({ data }) => setUser(data)).catch(logout).finally(() => setReady(true))
    return () => window.removeEventListener('temple-signout', logout)
  }, [])
  useEffect(() => {
    if (!user) return
    const controller = new AbortController()
    api.get('/settings', { signal: controller.signal }).then(({ data }) => setTemple(data)).catch(() => {})
    return () => controller.abort()
  }, [user])
  return <ThemeProvider theme={theme}><CssBaseline /><AppContext.Provider value={{ lang, setLang, t, money: value => rupee(value, lang), user, ready, authenticate, logout, temple, setTemple }}>
    <BrowserRouter><Router /></BrowserRouter>
  </AppContext.Provider></ThemeProvider>
}
createRoot(document.getElementById('root')).render(<App />)
