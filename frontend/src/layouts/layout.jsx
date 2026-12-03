import { useState } from 'react'
import { Button, Drawer, IconButton, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { NavLink, Outlet } from 'react-router-dom'
import { useApp } from '../hooks/context.js'

export function Language() {
  const { lang, setLang } = useApp()
  return <ToggleButtonGroup exclusive size="small" value={lang} onChange={(_, value) => value && setLang(value)} aria-label="Language / भाषा">
    <ToggleButton value="en" lang="en">English</ToggleButton><ToggleButton value="mr" lang="mr">मराठी</ToggleButton>
  </ToggleButtonGroup>
}
export function Brand() {
  const { t } = useApp()
  return <div className="brand"><img className="brand-mark" src="/temple-logo.png" alt="" width="48" height="48" /><strong>{t('app')}</strong></div>
}
const navigation = [
  ['/', 'dashboard', '▦'], ['/cash-in', 'cashIn', '+'], ['/cash-out', 'cashOut', '−'],
  ['/transactions', 'history', '≡'], ['/reports', 'reports', '▥'], ['/settings', 'settings', '⚙']
]
export default function Layout() {
  const { t, user, logout } = useApp()
  const [open, setOpen] = useState(false)
  const sidebar = <><Brand /><nav>{navigation.map(([path, key, icon]) => <NavLink end to={path} key={key} onClick={() => setOpen(false)}><span aria-hidden="true">{icon}</span>{t(key)}</NavLink>)}</nav>
    <div className="sidebar-user"><span className="avatar" aria-hidden="true">{user.name[0]}</span><div><strong>{user.name}</strong><Button size="small" onClick={logout}>{t('logout')}</Button></div></div></>
  return <div className="shell">
    <aside className="sidebar">{sidebar}</aside><Drawer open={open} onClose={() => setOpen(false)} slotProps={{ paper: { className: 'mobile-sidebar' } }}>{sidebar}</Drawer>
    <div className="workspace"><header className="topbar"><div className="mobile-brand"><IconButton aria-label={t('menu')} onClick={() => setOpen(true)}>☰</IconButton><Brand /></div><Language /></header>
      <main className="main"><Outlet /></main>
    </div>
  </div>
}
