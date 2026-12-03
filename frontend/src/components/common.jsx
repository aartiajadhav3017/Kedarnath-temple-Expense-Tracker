import { Alert, Box, Button, Card, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useApp } from '../hooks/context.js'
import { readImage } from '../services/api.js'

export function PageTitle({ title, help, children }) {
  const { t } = useApp()
  return <div className="page-title"><div><Typography variant="h4" component="h1">{t(title)}</Typography>{help && <Typography color="text.secondary">{t(help)}</Typography>}</div>{children}</div>
}
export function Feedback({ error }) {
  const { t } = useApp()
  return error ? <Alert severity="error">{t(error)}</Alert> : <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress size={28} aria-label={t('loading')} /></Box>
}
export function Select({ label, options, ...props }) {
  const { t } = useApp()
  return <TextField select label={t(label)} size="small" {...props}>{options.map(key => <MenuItem key={key} value={key === 'all' ? '' : key}>{t(key)}</MenuItem>)}</TextField>
}
export function Field({ label, ...props }) {
  const { t } = useApp()
  return <TextField size="small" label={t(label)} slotProps={props.type === 'date' ? { inputLabel: { shrink: true } } : undefined} {...props} />
}
export function Stats({ data, keys, className = "" }) {
  const { t, money } = useApp()
  return <div className={`stats ${className}`}>{keys.map(key => <Card key={key} variant="outlined" className={'stat stat-' + key}><Typography color="text.secondary">{t(key)}</Typography><Typography variant="h5">{money(data[key])}</Typography></Card>)}</div>
}
export function ImageField({ label, value, onChange, onError }) {
  const { t } = useApp()
  return <Stack spacing={1} alignItems="flex-start">
    <Typography variant="body2" fontWeight={700}>{t(label)}</Typography>
    {value && <img className="upload-preview" src={value} alt={t(label)} />}
    <Stack direction="row" gap={1} flexWrap="wrap">
      <Button component="label" variant="outlined">{t('upload')}<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={async event => {
        const file = event.target.files[0]
        event.target.value = ''
        if (!file) return
        try { onChange(await readImage(file)); onError('') } catch (error) { onError(error) }
      }} /></Button>
      {value && <Button onClick={() => onChange('')}>{t('remove')}</Button>}
    </Stack>
  </Stack>
}
