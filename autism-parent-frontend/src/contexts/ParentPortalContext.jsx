import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getParentPortal } from '../utils/parentApi'
import { getParent, saveParentSession } from '../utils/storage'

const ParentPortalContext = createContext(null)

const emptyData = {
  parent: null,
  children: [],
  primaryChild: null,
  enrollments: [],
  attendance: [],
  payments: [],
  referrals: [],
  summary: {
    childCount: 0,
    enrollmentCount: 0,
    activeEnrollmentCount: 0,
    progressLabel: 'Not started',
    pendingAmount: 0,
  },
}

export function ParentPortalProvider({ children }) {
  const session = getParent()
  const parentId = Number(session?.userId)
  const [data, setData] = useState(() => ({ ...emptyData, parent: session }))
  const [loading, setLoading] = useState(Boolean(parentId))
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    if (!Number.isFinite(parentId)) return
    try {
      setLoading(true)
      setError('')
      const next = await getParentPortal(parentId)
      setData(next)
      if (next?.parent) saveParentSession(next.parent)
    } catch (err) {
      setError(err.message || 'Could not load parent portal data.')
    } finally {
      setLoading(false)
    }
  }, [parentId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const value = useMemo(() => ({
    ...data,
    loading,
    error,
    refresh,
    parentId,
  }), [data, loading, error, refresh, parentId])

  return <ParentPortalContext.Provider value={value}>{children}</ParentPortalContext.Provider>
}

export function useParentPortal() {
  const value = useContext(ParentPortalContext)
  if (!value) throw new Error('useParentPortal must be used inside ParentPortalProvider')
  return value
}
