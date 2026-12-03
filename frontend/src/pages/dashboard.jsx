import { Button, Card, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp, useData } from '../hooks/context.js'
import { Feedback, Stats } from '../components/common.jsx'
import { LedgerTable } from './transactions.jsx'
import { defaultTempleName, formatDate, today } from '../utils/locale.js'

export function PaymentSummary({ data }) {
  const { t, money } = useApp()
  return <Card variant="outlined" className="panel"><Typography variant="h6">{t('methods')}</Typography>
    {['Cash','Gpay'].map((method, index) => <div className="payment-row" key={method}>
      <Typography fontWeight={700}>{t(index ? 'GPAY' : 'CASH')}</Typography>
      <div><span className="income">{money(data['in' + method])}</span><small>{t('cashIn')}</small></div>
      <div><span className="expense">{money(data['out' + method])}</span><small>{t('cashOut')}</small></div>
    </div>)}
  </Card>
}
export default function Dashboard() {
  const { t, lang, money, temple } = useApp()
  const result = useData('/dashboard/summary')
  const data = result.data
  const isoDate = today()
  const date = formatDate(isoDate)
  return <>
    <section className="hero">
      <div className="hero-copy"><div className="eyebrow">{temple?.name && temple.name !== defaultTempleName ? temple.name : t('app')}</div>
        <Typography variant="h4" component="h1">{t('overview')}</Typography>
        <Typography>{t('dashboardHelp')}</Typography>
        <div className="hero-controls">
          <Button component={Link} to="/cash-in?add=1" variant="contained">{t('addIn')}</Button>
          <Button component={Link} to="/cash-out?add=1" variant="outlined">{t('addOut')}</Button>
          <time className="hero-date" dateTime={isoDate}>{date}</time>
        </div>
      </div>
      <div className="hero-picture"><img src="/temple-photo.jpg" alt="" width="760" height="760" /></div>
    </section>
    {!data ? <Feedback error={result.error} /> : <>
      <Stats data={data} keys={['income','expenses','balance','cash','gpay']} />
      <div className="today-strip"><div><span>{t('todayIn')}</span><strong className="income">{money(data.today.income)}</strong></div>
        <div><span>{t('todayOut')}</span><strong className="expense">{money(data.today.expenses)}</strong></div></div>
      <div className="split">
        <Card variant="outlined" className="panel"><Typography variant="h6">{t('monthly')}</Typography>
          <div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.months} margin={{ top: 12, right: 6, left: 0 }}>
            <CartesianGrid stroke="#f0e5db" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tickFormatter={month => new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', { month: 'short', timeZone: 'UTC' }).format(new Date(month + '-01'))} />
            <YAxis axisLine={false} tickLine={false} allowDecimals={false} /><Tooltip formatter={value => money(value)} labelFormatter={month => new Intl.DateTimeFormat(lang === 'mr' ? 'mr-IN' : 'en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(month + '-01'))} />
            <Legend /><Bar dataKey="income" name={t('cashIn')} fill="#16845c" radius={[5,5,0,0]} maxBarSize={27} /><Bar dataKey="expenses" name={t('cashOut')} fill="#cb4d3b" radius={[5,5,0,0]} maxBarSize={27} />
          </BarChart></ResponsiveContainer></div>
        </Card>
        <PaymentSummary data={data} />
      </div>
      <Card variant="outlined"><div className="panel-heading"><Typography variant="h6">{t('recent')}</Typography><Button component={Link} to="/transactions">{t('viewAll')}</Button></div><LedgerTable rows={data.recent} /></Card>
    </>}
  </>
}
