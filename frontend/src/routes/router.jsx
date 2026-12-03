import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from '../hooks/context.js'
import { Feedback } from '../components/common.jsx'
import Layout from '../layouts/layout.jsx'
import Login from '../pages/login.jsx'
import Dashboard from '../pages/dashboard.jsx'
import Transactions from '../pages/transactions.jsx'
import Reports from '../pages/reports.jsx'
import Settings from '../pages/settings.jsx'

export default function Router() {
  const { user, ready } = useApp()
  if (!ready) return <Feedback />
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
      <Route index element={<Dashboard />} />
      <Route path="/cash-in" element={<Transactions key="cash-in" mode="CASH_IN" />} />
      <Route path="/cash-out" element={<Transactions key="cash-out" mode="CASH_OUT" />} />
      <Route path="/transactions" element={<Transactions key="history" />} />
      <Route path="/reports" element={<Reports />} />
      <Route path="/settings" element={<Settings />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
