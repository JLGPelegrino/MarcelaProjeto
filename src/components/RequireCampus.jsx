import { Navigate, Outlet } from 'react-router-dom'
import { getItem } from '../lib/storage'

export default function RequireCampus() {
  if (!getItem('campusSelecionado')) return <Navigate to="/selecionar-campus" replace />
  return <Outlet />
}
