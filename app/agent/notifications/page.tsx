"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Bell, 
  AlertTriangle, 
  IndianRupee, 
  Calendar, 
  CheckCircle2,
  Info,
  Clock,
  Trash2,
  Loader2
} from "lucide-react"
import { getNotifications, markNotificationAsRead, markAllNotificationsAsRead, deleteNotification as deleteNotificationAPI } from "@/lib/api-client"

const typeConfig = {
  overdue: { icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive/10" },
  target: { icon: IndianRupee, color: "text-accent", bg: "bg-accent/10" },
  assignment: { icon: Calendar, color: "text-blue-500", bg: "bg-blue-500/10" },
  reminder: { icon: Clock, color: "text-orange-500", bg: "bg-orange-500/10" },
  success: { icon: CheckCircle2, color: "text-accent", bg: "bg-accent/10" },
  info: { icon: Info, color: "text-muted-foreground", bg: "bg-secondary" },
}

export default function AgentNotificationsPage() {
  const [notificationList, setNotificationList] = useState<any[]>([])
  const [filter, setFilter] = useState("all")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotifications()
  }, [])

  const loadNotifications = async () => {
    setLoading(true)
    const response = await getNotifications()
    if (response.success && response.data) {
      setNotificationList(response.data)
    }
    setLoading(false)
  }

  const unreadCount = notificationList.filter(n => !n.is_read).length

  const filteredNotifications = notificationList.filter(n => {
    if (filter === "all") return true
    if (filter === "unread") return !n.is_read
    return n.category === filter
  })

  const markAsRead = async (id: string) => {
    setNotificationList(prev => 
      prev.map(n => n.id === id ? { ...n, is_read: true } : n)
    )
    await markNotificationAsRead(id)
  }

  const markAllAsRead = async () => {
    setNotificationList(prev => prev.map(n => ({ ...n, is_read: true })))
    await markAllNotificationsAsRead()
  }

  const deleteNotification = async (id: string) => {
    setNotificationList(prev => prev.filter(n => n.id !== id))
    await deleteNotificationAPI(id)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="text-muted-foreground mt-1">Collection alerts and reminders</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" onClick={markAllAsRead}>
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                All Notifications
                {unreadCount > 0 && (
                  <Badge variant="destructive">{unreadCount} new</Badge>
                )}
              </CardTitle>
              <CardDescription>Stay updated with collection alerts</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={filter} onValueChange={setFilter} className="w-full">
            <TabsList className="mb-6">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
              <TabsTrigger value="overdue">Overdue</TabsTrigger>
              <TabsTrigger value="target">Targets</TabsTrigger>
              <TabsTrigger value="reminder">Reminders</TabsTrigger>
            </TabsList>

            <TabsContent value={filter} className="mt-0">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-accent" />
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredNotifications.length === 0 ? (
                    <div className="text-center py-12">
                      <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-medium text-foreground">No notifications</h3>
                      <p className="text-sm text-muted-foreground">You're all caught up!</p>
                    </div>
                  ) : (
                    filteredNotifications.map((notification) => {
                      const config = typeConfig[notification.type as keyof typeof typeConfig] || typeConfig.info
                      return (
                        <div
                          key={notification.id}
                          className={`flex items-start gap-4 p-4 rounded-lg border transition-colors cursor-pointer ${
                            notification.is_read 
                              ? "bg-card border-border" 
                              : "bg-accent/5 border-accent/30"
                          }`}
                          onClick={() => markAsRead(notification.id)}
                        >
                          <div className={`h-10 w-10 rounded-full ${config.bg} flex items-center justify-center flex-shrink-0`}>
                            <config.icon className={`h-5 w-5 ${config.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h4 className={`font-medium ${notification.is_read ? "text-foreground" : "text-foreground"}`}>
                                  {notification.title}
                                  {!notification.is_read && (
                                    <span className="ml-2 inline-block h-2 w-2 rounded-full bg-accent" />
                                  )}
                                </h4>
                                <p className="text-sm text-muted-foreground mt-1">{notification.message}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  {new Date(notification.created_at).toLocaleString()}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="flex-shrink-0"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  deleteNotification(notification.id)
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
