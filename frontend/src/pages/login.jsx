import { useState } from 'react'
import { Alert, Button, Card, Stack, Typography } from '@mui/material'
import { Navigate } from 'react-router-dom'
import { useApp } from '../hooks/context.js'
import { api, errorCode } from '../services/api.js'
import { Brand, Language } from '../layouts/layout.jsx'
import { Field } from '../components/common.jsx'

export default function Login() {
  const { t, user, authenticate } = useApp()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (user) return <Navigate to="/" replace />
  async function submit(event) {
    event.preventDefault()
    setError('')
    setPending(true)
    try { authenticate((await api.post('/auth/login', Object.fromEntries(new FormData(event.currentTarget)))).data) }
    catch (err) { setError(errorCode(err)) }
    finally { setPending(false) }
  }
  return <div className="login"><div className="login-top"><Language /></div><Card variant="outlined" className="login-card">
    <div className="login-copy">
      <Brand /><Typography variant="h4" component="h1">{t('login')}</Typography><Typography color="text.secondary">{t('loginHelp')}</Typography>
      <Stack spacing={2} component="form" onSubmit={submit} sx={{ mt: 3 }}>
        {error && <Alert severity="error">{t(error)}</Alert>}
        <Field label="email" name="email" autoComplete="username" type="email" required />
        <Field label="password" name="password" autoComplete="current-password" type="password" required />
        <Button variant="contained" type="submit" disabled={pending}>{t('login')}</Button>
      </Stack>
    </div>
    <div className="login-picture"><img src="/temple-photo.jpg" alt="" width="760" height="760" /></div>
  </Card></div>
}
