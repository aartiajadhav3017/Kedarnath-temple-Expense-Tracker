import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow, Tab, Tabs, Typography } from '@mui/material'
import { useApp, useData } from '../hooks/context.js'
import { api, errorCode } from '../services/api.js'
import { CashInDraft } from '../components/cash-in-draft.jsx'
import { periodRange } from '../utils/period.js'
import { categories, formatDate, today } from '../utils/locale.js'
import { Feedback, Field, ImageField, PageTitle, Select, Stats } from '../components/common.jsx'

export function LedgerTable({ rows, onAction, mode }) {
  const { t, money } = useApp()
  const columns = [
    { key: 'date', className: 'ledger-date', render: row => formatDate(row.date) },
    { key: 'type', render: row => <span className={'badge ' + row.transactionType}>{t(row.transactionType)}</span> },
    { key: 'person', className: 'ledger-person', render: row => <><strong title={row.donorName || row.paidTo}>{row.donorName || row.paidTo}</strong>{row.description && <Typography variant="body2" color="text.secondary" title={row.description}>{row.description}</Typography>}</> },
    { key: 'village', render: row => row.villageName || '—' },
    { key: 'category', show: mode !== 'CASH_IN', render: row => row.expenseCategory ? t(row.expenseCategory) : '—' },
    { key: 'method', render: row => t(row.paymentMethod) },
    { key: 'cashIn', show: mode !== 'CASH_OUT', align: 'right', className: 'ledger-amount income', render: row => row.transactionType === 'CASH_IN' ? money(row.amount) : '—' },
    { key: 'receiptTotal', show: mode === 'CASH_IN', align: 'right', className: 'ledger-amount', render: row => money(row.receiptAmount ?? row.amount) },
    { key: 'pendingAmount', show: mode === 'CASH_IN', align: 'right', className: 'ledger-amount', render: row => money(unpaid(row)) },
    { key: 'cashOut', show: mode !== 'CASH_IN', align: 'right', className: 'ledger-amount expense', render: row => row.transactionType === 'CASH_OUT' ? money(row.amount) : '—' },
    { key: 'actions', show: Boolean(onAction), className: 'ledger-actions', render: row => <Stack direction="row" spacing={0.75}>
      {['view','edit','delete'].map(action => <Button size="small" variant="outlined" key={action} onClick={() => onAction(action, row)} color={action === 'delete' ? 'error' : 'primary'}>{t(action)}</Button>)}
    </Stack> }
  ].filter(column => column.show !== false)
  return <TableContainer className={onAction ? "transaction-scroll" : undefined} tabIndex={onAction ? 0 : undefined} role={onAction ? "region" : undefined} aria-label={onAction ? t("history") : undefined}><Table size="small" stickyHeader={Boolean(onAction)} sx={{ minWidth: mode ? 690 : 830 }}>
    <TableHead><TableRow>{columns.map(({ key, align, className }) =>
      <TableCell key={key} align={align} className={className}>{t(mode === 'CASH_IN' && key === 'cashIn' ? 'paidAmount' : key)}</TableCell>)}</TableRow></TableHead>
    <TableBody>{rows.map(row => <TableRow key={row._id} hover>{columns.map(({ key, align, className, render }) =>
      <TableCell key={key} align={align} className={className}>{render(row)}</TableCell>)}</TableRow>)}</TableBody>
  </Table>{!rows.length && <Typography className="empty">{t('empty')}</Typography>}</TableContainer>
}
const unpaid = row => (Math.round((row.receiptAmount ?? row.amount) * 100) - Math.round(row.amount * 100)) / 100
const base = { donorName: '', villageName: '', cashInType: 'DENAGI', paidTo: '', expenseCategory: '', description: '', amount: '', receiptAmount: '', paymentMethod: 'CASH', remark: '', billImage: '' }
function Editor({ type, row, close, saved }) {
  const { t } = useApp()
  const [values, setValues] = useState({ ...base, ...row, date: row?.date?.slice(0, 10) || today() })
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const incoming = type === 'CASH_IN'
  const gpay = incoming && values.paymentMethod === 'GPAY'
  const settings = useData(gpay ? '/settings' : null)
  const set = (key, value) => setValues(current => ({ ...current, [key]: value }))
  const bind = key => ({ value: values[key], onChange: event => set(key, event.target.value) })
  async function submit(event) {
    event.preventDefault()
    setPending(true)
    setError('')
    try {
      const { date, amount, receiptAmount, paymentMethod, remark, donorName, villageName, cashInType, paidTo, expenseCategory, description, billImage } = values
      const input = { date, amount, paymentMethod, remark, ...(incoming ? { donorName, villageName, cashInType, receiptAmount } : { paidTo, expenseCategory, description, billImage }) }
      if (row) await api.put('/transactions/' + row._id, input)
      else await api.post('/transactions/' + (incoming ? 'cash-in' : 'cash-out'), input)
      saved('saved')
    } catch (err) { setError(errorCode(err)) }
    finally { setPending(false) }
  }
  return <Box component="form" onSubmit={submit}>
    <DialogContent dividers>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{t(error)}</Alert>}
      <div className="fields">
        {incoming ? <>
          <Field label="donor" required {...bind('donorName')} /><Field label="village" required {...bind('villageName')} />
          <Select label="donation" options={['DENAGI','VARGANI']} {...bind('cashInType')} />
        </> : <>
          <Select label="category" required options={categories} {...bind('expenseCategory')} /><Field label="paidTo" required {...bind('paidTo')} />
          <Field label="description" {...bind('description')} />
        </>}
        <Select label="method" options={['CASH','GPAY']} {...bind('paymentMethod')} />
        {gpay && <div className="qr-box span-all">
          {!settings.data ? <Feedback error={settings.error} /> : <>{settings.data.qr ? <img src={settings.data.qr} alt={t('qr')} /> : <Typography>{t('noQr')}</Typography>}
          {settings.data.upi && <Typography fontWeight={700}>{settings.data.upi}</Typography>}</>}
          <Typography variant="body2">{t('qrHelp')}</Typography>
        </div>}
        {incoming && <Field label="receiptTotal" type="number" helperText={t('receiptHelp')} slotProps={{ htmlInput: { min: '0.01', step: '0.01' } }} {...bind('receiptAmount')} />}
        <Field label={incoming ? 'paidAmount' : 'amount'} required type="number" slotProps={{ htmlInput: { min: '0.01', step: '0.01' } }} {...bind('amount')} />
        <Field label="date" required type="date" {...bind('date')} />
        <Field className="span-all" label="remark" multiline minRows={2} {...bind('remark')} />
        {!incoming && <div className="span-all"><ImageField label="bill" value={values.billImage} onChange={value => set('billImage', value)} onError={setError} /></div>}
      </div>
    </DialogContent>
    <DialogActions><Button onClick={close} disabled={pending}>{t('cancel')}</Button><Button type="submit" variant="contained" disabled={pending}>{t('save')}</Button></DialogActions>
  </Box>
}
function Details({ row }) {
  const { t, money } = useApp()
  const data = { date: formatDate(row.date), type: t(row.transactionType), donor: row.donorName, village: row.villageName,
    donation: row.cashInType && t(row.cashInType), paidTo: row.paidTo, category: row.expenseCategory && t(row.expenseCategory),
    description: row.description, method: t(row.paymentMethod),
    ...(row.transactionType === 'CASH_IN'
      ? { receiptTotal: money(row.receiptAmount ?? row.amount), paidAmount: money(row.amount), pendingAmount: money(unpaid(row)) }
      : { amount: money(row.amount) }),
    remark: row.remark }
  return <div className="fields">{Object.entries(data).filter(([,value]) => value).map(([key, value]) => <div key={key}><Typography variant="body2" color="text.secondary">{t(key)}</Typography><Typography>{value}</Typography></div>)}
    {row.billImage && <img className="upload-preview span-all" src={row.billImage} alt={t('bill')} />}
  </div>
}
export default function Transactions({ mode = '' }) {
  const { t, lang, user } = useApp()
  const [tab, setTab] = useState('posted')
  const draft = useData(mode === 'CASH_IN' && user.role === 'admin' ? '/transactions/cash-in/draft' : null)
  const [period, setPeriod] = useState('')
  const [anchor, setAnchor] = useState(today)
  const [query, setQuery] = useState({ search: '', type: '', method: '', from: '', to: '', sort: 'latest', page: 1, limit: 10 })
  const [version, setVersion] = useState(0)
  const refresh = () => setVersion(value => value + 1)
  useEffect(() => {
    if (mode !== 'CASH_IN' || tab !== 'posted') return
    const reloadWhenVisible = () => {
      if (document.visibilityState === 'visible') setVersion(value => value + 1)
    }
    document.addEventListener('visibilitychange', reloadWhenVisible)
    return () => document.removeEventListener('visibilitychange', reloadWhenVisible)
  }, [mode, tab])
  const [params, setParams] = useSearchParams()
  const [modal, setModal] = useState(() => mode && params.has('add') ? { action: 'add', type: mode } : null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const endpoint = '/transactions' + (mode === 'CASH_IN' ? '/cash-in' : mode === 'CASH_OUT' ? '/cash-out' : '')
  const preset = mode && period && period !== 'custom'
  const dates = preset ? periodRange(period, anchor) : { from: query.from, to: query.to }
  const valid = !preset || Boolean(anchor)
  const list = useData(valid ? endpoint : null, { ...query, ...dates }, version)
  const detail = useData(modal?.id && ['view','edit'].includes(modal.action) ? '/transactions/' + modal.id : null)
  const update = (key, value) => setQuery(current => ({ ...current, page: 1, [key]: value }))
  const bind = key => ({ value: query[key], onChange: event => update(key, event.target.value) })
  const open = (action, row) => { setError(''); setNotice(''); setModal({ action, id: row?._id, type: row?.transactionType || mode }) }
  const close = () => { setModal(null); if (params.has('add')) setParams({}, { replace: true }) }
  function saved(message) { setTab('posted'); close(); setNotice(message); setVersion(value => value + 1); update('page', 1) }
  async function remove() {
    setPending(true)
    try { await api.delete('/transactions/' + modal.id); saved('deleted') }
    catch (err) { setError(errorCode(err)) }
    finally { setPending(false) }
  }
  const hasDraft = Boolean(draft.data?.length)

  const title = mode === 'CASH_IN' ? 'cashIn' : mode === 'CASH_OUT' ? 'cashOut' : 'history'
  return <div className="transaction-page">
    <PageTitle title={title} help={mode === 'CASH_IN' ? 'interest' : mode === 'CASH_OUT' ? 'spending' : 'ledger'}>
      {mode && <Button variant="contained" onClick={() => open('add')}>{t(mode === 'CASH_IN' ? 'addIn' : 'addOut')}</Button>}
    </PageTitle>
    {notice && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice('')}>{t(notice)}</Alert>}
    {hasDraft && <Tabs value={tab} onChange={(_, next) => setTab(next)} aria-label={t('cashIn')} className="transaction-tabs">
      <Tab value="posted" label={t('postedCashIn')} onClick={refresh} />
      <Tab value="draft" label={t('bookDraft') + ' (' + draft.data.length + ')'} />
    </Tabs>}
    {draft.error && <Alert severity="error" sx={{ mb: 2 }}>{t('draftUnavailable')}</Alert>}
    {hasDraft && tab === 'draft' ? <CashInDraft rows={draft.data} /> : <Card variant="outlined" className="transaction-card">
      <div className="filters transaction-filters">
        <Field label="search" {...bind('search')} />
        {!mode && <Select label="type" options={['all','CASH_IN','CASH_OUT']} {...bind('type')} />}
        <Select label="method" options={['all','CASH','GPAY']} {...bind('method')} />
        {mode && <Select label="transactionPeriod" options={['all','daily','weekly','monthlyPeriod','yearly','custom']} value={period} onChange={event => {
          setPeriod(event.target.value)
          setQuery(current => ({ ...current, page: 1, from: '', to: '' }))
        }} />}
        {preset ? <Field label="periodDate" type="date" value={anchor} onChange={event => {
          setAnchor(event.target.value)
          update('page', 1)
        }} /> : (!mode || period === 'custom') && <>
          <Field label="from" type="date" {...bind('from')} /><Field label="to" type="date" {...bind('to')} />
        </>}
        <Select label="sort" options={['latest','oldest']} {...bind('sort')} />
        {mode === 'CASH_IN' && <Button variant="outlined" onClick={refresh}>{t('refreshTransactions')}</Button>}
      </div>
      {!valid ? <Alert severity="error">{t('INVALID_DATE')}</Alert> : list.data ? <>
        <Stats data={list.data} keys={['balance']} className="ledger-balance" />
        <LedgerTable rows={list.data.rows} mode={mode} onAction={open} /><TablePagination component="div" count={list.data.count} page={query.page - 1}
        rowsPerPage={query.limit} rowsPerPageOptions={[10,25,50]} onPageChange={(_, page) => update('page', page + 1)}
        onRowsPerPageChange={event => update('limit', Number(event.target.value))} labelRowsPerPage={t('pageSize')}
        labelDisplayedRows={({ from, to, count }) => [from, to, count].map(n => new Intl.NumberFormat(lang === 'mr' ? 'mr-IN' : 'en-IN').format(n)).join(' / ')}
        getItemAriaLabel={kind => t(kind)} /></> : <Feedback error={list.error} />}
    </Card>}
    <Dialog open={Boolean(modal)} onClose={pending ? undefined : close} maxWidth="sm" fullWidth>
      {modal && <><DialogTitle>{t(modal.action === 'add' ? (modal.type === 'CASH_IN' ? 'addIn' : 'addOut') : modal.action)}</DialogTitle>
        {modal.action === 'delete' ? <><DialogContent>{error && <Alert severity="error" sx={{ mb: 2 }}>{t(error)}</Alert>}{t('removeConfirm')}</DialogContent>
          <DialogActions><Button onClick={close} disabled={pending}>{t('cancel')}</Button><Button color="error" onClick={remove} disabled={pending}>{t('delete')}</Button></DialogActions></>
          : modal.action === 'add' || (modal.action === 'edit' && detail.data) ? <Editor type={modal.type} row={detail.data} close={close} saved={saved} />
          : <><DialogContent dividers>{detail.data ? <Details row={detail.data} /> : <Feedback error={detail.error} />}</DialogContent>
            <DialogActions><Button onClick={close}>{t('close')}</Button></DialogActions></>}
      </>}
    </Dialog>
  </div>
}
