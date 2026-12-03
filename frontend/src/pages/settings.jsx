import { useState } from 'react'
import { Alert, Box, Button, Card, Stack, Typography } from '@mui/material'
import { useApp, useData } from '../hooks/context.js'
import { api, errorCode } from '../services/api.js'
import { Feedback, Field, ImageField, PageTitle } from '../components/common.jsx'

function TempleForm({ initial }) {
  const { t, setTemple } = useApp()
  const [form, setForm] = useState({ ...initial, upi: initial.upi || '' })
  const [status, setStatus] = useState({})
  const [pending, setPending] = useState(false)
  const bind = key => ({ value: form[key], onChange: event => setForm({ ...form, [key]: event.target.value }) })
  async function submit(event) {
    event.preventDefault()
    setPending(true)
    try {
      const { data } = await api.put('/settings', form)
      setTemple(data)
      setStatus({ success: 'saved' })
    } catch (err) { setStatus({ error: errorCode(err) }) }
    finally { setPending(false) }
  }
  return <Card variant="outlined" className="panel" component="form" onSubmit={submit}>
    <Typography variant="h6" sx={{ mb: 2 }}>{t('setup')}</Typography>
    <Status status={status} />
    <div className="fields">
      <Field label="templeName" required {...bind('name')} /><Field label="upi" {...bind('upi')} />
      <Field label="openingCash" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} {...bind('cash')} />
      <Field label="openingGpay" type="number" required slotProps={{ htmlInput: { min: 0, step: '0.01' } }} {...bind('gpay')} />
      <div className="span-all"><ImageField label="qr" value={form.qr} onChange={qr => setForm(current => ({ ...current, qr }))} onError={error => setStatus({ error })} /></div>
    </div>
    <Button sx={{ mt: 3 }} type="submit" variant="contained" disabled={pending}>{t('save')}</Button>
  </Card>
}
function Status({ status }) {
  const { t } = useApp()
  const message = status.error || status.success
  return message && <Alert sx={{ mb: 2 }} severity={status.error ? 'error' : 'success'}>{t(message)}</Alert>
}
function PasswordForm() {
  const { t, authenticate } = useApp()
  const [status, setStatus] = useState({})
  const [pending, setPending] = useState(false)
  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    setPending(true)
    try {
      const { data } = await api.put('/auth/password', Object.fromEntries(new FormData(form)))
      authenticate(data)
      form.reset()
      setStatus({ success: 'saved' })
    } catch (err) { setStatus({ error: errorCode(err) }) }
    finally { setPending(false) }
  }
  return <Box component="form" onSubmit={submit} sx={{ mt: 3 }}>
    <Typography variant="h6" sx={{ mb: 2 }}>{t('change')}</Typography><Status status={status} />
    <Stack spacing={2}><Field label="current" name="currentPassword" type="password" autoComplete="current-password" required />
      <Field label="new" name="newPassword" type="password" autoComplete="new-password" required slotProps={{ htmlInput: { minLength: 12 } }} />
      <Button type="submit" variant="outlined" disabled={pending} sx={{ alignSelf: 'flex-start' }}>{t('change')}</Button></Stack>
  </Box>
}
export default function Settings() {
  const { t, user } = useApp()
  const result = useData('/settings')
  return <><PageTitle title="settings" /><div className="split">
    {result.data ? <TempleForm initial={result.data} /> : <Feedback error={result.error} />}
    <Card variant="outlined" className="panel"><Typography variant="h6" sx={{ mb: 2 }}>{t('profile')}</Typography>
      <Typography color="text.secondary" variant="body2">{t('name')}</Typography><Typography sx={{ mb: 1 }}>{user.name}</Typography>
      <Typography color="text.secondary" variant="body2">{t('email')}</Typography><Typography sx={{ overflowWrap: 'anywhere' }}>{user.email}</Typography>
      <PasswordForm />
    </Card>
  </div></>
}
