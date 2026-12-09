import { useContext } from 'react'
import { OturumContext } from '../context/OturumContext'

export function useOturum() {
  const oturum = useContext(OturumContext)
  if (!oturum) throw new Error('useOturum, OturumProvider içinde kullanılmalıdır.')
  return oturum
}
