import { useState } from 'react'
import { Alert, Card, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow } from '@mui/material'
import { useApp } from '../hooks/context.js'
import { formatDate } from '../utils/locale.js'

const headings = ['bookEntry', 'date', 'donor', 'village', 'donation', 'method', 'bookAmount', 'draftStatus', 'draftNotes']
const methods = { Cash: 'CASH', GPay: 'GPAY' }
const statuses = { 'Crossed out': 'draftCrossed', 'Resolve / review': 'draftResolve', 'Check transcription': 'draftCheck' }

export function CashInDraft({ rows }) {
  const { t, money } = useApp()
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(25)
  return <Card variant="outlined" className="transaction-card">
    <Alert severity="warning" sx={{ borderRadius: 0 }}>{t('draftNotice')}</Alert>
    <TableContainer className="transaction-scroll" tabIndex={0} role="region" aria-label={t("bookDraft")}>
      <Table size="small" stickyHeader sx={{ minWidth: 985 }}>
        <TableHead><TableRow>{headings.map(key =>
          <TableCell key={key} align={key === 'bookAmount' ? 'right' : 'left'}>{t(key)}</TableCell>
        )}</TableRow></TableHead>
        <TableBody>{rows.slice(page * limit, (page + 1) * limit).map(row => <TableRow key={row.entry} hover>
          <TableCell>{row.entry}</TableCell>
          <TableCell className="ledger-date">{formatDate(row.date)}</TableCell>
          <TableCell className="ledger-person">{row.name || '—'}</TableCell>
          <TableCell>{row.village || '—'}</TableCell>
          <TableCell>{row.type || '—'}</TableCell>
          <TableCell>{methods[row.method] ? t(methods[row.method]) : row.method || '—'}</TableCell>
          <TableCell align="right" className="ledger-amount">{row.amount == null ? '—' : money(row.amount)}</TableCell>
          <TableCell>{t(statuses[row.status] || 'draftCheck')}</TableCell>
          <TableCell sx={{ minWidth: 190 }}>{row.note || '—'}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </TableContainer>
    <TablePagination component="div" count={rows.length} page={page} rowsPerPage={limit} rowsPerPageOptions={[10,25,50]}
      onPageChange={(_, value) => setPage(value)} onRowsPerPageChange={event => { setLimit(Number(event.target.value)); setPage(0) }}
      labelRowsPerPage={t('pageSize')} getItemAriaLabel={kind => t(kind)} />
  </Card>
}
