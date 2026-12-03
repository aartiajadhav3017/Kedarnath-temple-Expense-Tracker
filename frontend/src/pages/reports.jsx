import { useState } from 'react'
import { periodRange } from '../utils/period.js'
import { Alert, Button, Card, Typography } from '@mui/material'
import { useApp, useData } from '../hooks/context.js'
import { api, errorCode } from '../services/api.js'
import { today } from '../utils/locale.js'
import { Feedback, Field, PageTitle, Select, Stats } from '../components/common.jsx'
import { LedgerTable } from './transactions.jsx'
import { PaymentSummary } from './dashboard.jsx'

export default function Reports() {
  const { t, lang, money } = useApp()
  const [period, setPeriod] = useState('monthlyPeriod')
  const [anchor, setAnchor] = useState(today)
  const [custom, setCustom] = useState({ from: today(), to: today() })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const params = periodRange(period, anchor, custom)
  const valid = period === 'complete' || (params.from && params.to && params.from <= params.to)
  const result = useData(valid ? '/reports/summary' : null, params)
  async function download() {
    setPending(true)
    setError('')
    try {
      const { data } = await api.get('/reports/excel', { params: { ...params, lang }, responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'temple-transactions.xlsx'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) { setError(errorCode(err)) }
    finally { setPending(false) }
  }
  return <>
    <PageTitle title="reports" help="reportHelp"><Button variant="contained" disabled={!result.data || pending} onClick={download}>{t('excel')}</Button></PageTitle>
    <Card variant="outlined" className="filters">
      <Select label="period" options={['daily','weekly','monthlyPeriod','yearly','custom','complete']} value={period} onChange={event => setPeriod(event.target.value)} />
      {period === 'custom' ? ['from','to'].map(key => <Field key={key} label={key} type="date" value={custom[key]} onChange={event => setCustom({ ...custom, [key]: event.target.value })} />)
        : period !== 'complete' && <Field label="anchor" type="date" value={anchor} onChange={event => setAnchor(event.target.value)} />}
    </Card>
    {error && <Alert severity="error">{t(error)}</Alert>}
    {!valid ? <Alert severity="error">{t(params.from && params.to ? 'INVALID_RANGE' : 'INVALID_DATE')}</Alert> : !result.data ? <Feedback error={result.error} /> : <>
      <Stats data={result.data} keys={['income','expenses','net','inCash','inGpay','outCash','outGpay']} />
      <div className="report-grid">
        {['donors','villages','donations','categories'].map(key => <Card key={key} variant="outlined" className="panel">
          <Typography variant="h6">{t(key)}</Typography>
          {result.data[key].length ? result.data[key].map(row => <div className="group-row" key={row.label}><span>{key === 'donations' || key === 'categories' ? t(row.label) : row.label}</span><strong>{money(row.amount)}</strong></div>)
            : <Typography color="text.secondary" sx={{ mt: 1 }}>{t('noData')}</Typography>}
        </Card>)}
        <PaymentSummary data={result.data} />
      </div>
      <Card variant="outlined"><div className="panel-heading"><Typography variant="h6">{t('history')}</Typography></div><LedgerTable rows={result.data.rows} /></Card>
    </>}
  </>
}
