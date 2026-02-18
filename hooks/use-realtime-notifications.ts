"use client"

import { useState, useEffect, useCallback } from 'react'
import { getNotifications, type Notification } from '@/lib/api-client'

export function useRealTimeNotifications(pollingInterval = 30000) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  const fetchNotifications = useCallback(async () => {
    if (!mounted) return
    
    try {
      const result = await getNotifications()
      if (result.success && result.data) {
        setNotifications(result.data)
        setUnreadCount(result.data.filter(n => !n.is_read).length)
        setError(null)
      } else {
        setError(result.error || 'Failed to fetch notifications')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }, [mounted])

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted) return
    
    // Initial fetch
    fetchNotifications()

    // Set up polling
    const interval = setInterval(fetchNotifications, pollingInterval)

    return () => clearInterval(interval)
  }, [fetchNotifications, pollingInterval, mounted])

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refetch: fetchNotifications
  }
}