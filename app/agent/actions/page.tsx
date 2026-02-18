"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  IndianRupee, 
  Phone, 
  MapPin, 
  FileText, 
  Users, 
  Clock, 
  AlertTriangle,
  Calendar,
  Search,
  Bell,
  Loader2
} from "lucide-react"
import Link from "next/link"
import { getAgentKPIs } from "@/lib/api-client"

const quickActions = [
  {
    title: "Collect Payment",
    description: "Record a new EMI collection",
    icon: IndianRupee,
    href: "/agent/collect",
    color: "bg-accent text-accent-foreground",
  },
  {
    title: "View Assigned Loans",
    description: "Check your loan assignments",
    icon: FileText,
    href: "/agent/loans",
    color: "bg-blue-500 text-white",
  },
  {
    title: "Pending Dues",
    description: "View overdue payments",
    icon: AlertTriangle,
    href: "/agent/pending",
    color: "bg-destructive text-destructive-foreground",
  },
  {
    title: "Today's Summary",
    description: "Check daily progress",
    icon: Calendar,
    href: "/agent/summary",
    color: "bg-purple-500 text-white",
  },
]

const shortcuts = [
  {
    title: "Search Customer",
    description: "Find a customer by name or phone",
    icon: Search,
    href: "/agent/loans",
  },
  {
    title: "Call Support",
    description: "Contact office for assistance",
    icon: Phone,
    href: "tel:+919876543210",
  },
  {
    title: "View Notifications",
    description: "Check alerts and reminders",
    icon: Bell,
    href: "/agent/notifications",
  },
  {
    title: "Collection History",
    description: "View past transactions",
    icon: Clock,
    href: "/agent/history",
  },
]

export default function QuickActionsPage() {
  const [loading, setLoading] = useState(true)
  const [todayStats, setTodayStats] = useState({
    pendingVisits: 0,
    overdueAccounts: 0,
    targetRemaining: 0,
  })

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    setLoading(true)
    const kpisRes = await getAgentKPIs()
    
    console.log('[Quick Actions] KPIs Response:', kpisRes)
    
    if (kpisRes.success && kpisRes.data) {
      console.log('[Quick Actions] KPIs Data:', kpisRes.data)
      
      const stats = {
        pendingVisits: kpisRes.data.pendingVisits || 0,
        overdueAccounts: kpisRes.data.pendingCollections || 0,
        targetRemaining: (kpisRes.data.todaysTarget || 0) - (kpisRes.data.todaysCollected || 0),
      }
      
      console.log('[Quick Actions] Calculated Stats:', stats)
      setTodayStats(stats)
    } else {
      console.error('[Quick Actions] Failed to load KPIs:', kpisRes.error)
    }
    setLoading(false)
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Quick Actions</h1>
        <p className="text-muted-foreground mt-1">Rapid access to common tasks</p>
      </div>

      {/* Today's Priorities */}
      <Card className="border-accent/50 bg-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-accent" />
            Today's Priorities
          </CardTitle>
          <CardDescription>Tasks requiring immediate attention</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-accent" />
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <Link href="/agent/loans">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border cursor-pointer transition-all hover:shadow-md hover:border-accent/50">
                  <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center">
                    <MapPin className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">{todayStats.pendingVisits}</p>
                    <p className="text-sm text-muted-foreground">Pending Visits</p>
                  </div>
                </div>
              </Link>
              <Link href="/agent/pending">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border cursor-pointer transition-all hover:shadow-md hover:border-accent/50">
                  <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                    <AlertTriangle className="h-6 w-6 text-destructive" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-destructive">{todayStats.overdueAccounts}</p>
                    <p className="text-sm text-muted-foreground">Overdue Accounts</p>
                  </div>
                </div>
              </Link>
              <Link href="/agent/dashboard">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-card border border-border cursor-pointer transition-all hover:shadow-md hover:border-accent/50">
                  <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center">
                    <IndianRupee className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-foreground">₹{todayStats.targetRemaining.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">Target Remaining</p>
                  </div>
                </div>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Primary Actions */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Primary Actions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.title} href={action.href}>
              <Card className="h-full cursor-pointer transition-all hover:shadow-md hover:border-accent/50">
                <CardContent className="pt-6">
                  <div className={`h-12 w-12 rounded-lg ${action.color} flex items-center justify-center mb-4`}>
                    <action.icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground">{action.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{action.description}</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Shortcuts */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Shortcuts</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((shortcut) => (
            <Link key={shortcut.title} href={shortcut.href}>
              <Card className="h-full cursor-pointer transition-all hover:shadow-md hover:border-accent/50">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="h-10 w-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                      <shortcut.icon className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="font-medium text-foreground">{shortcut.title}</h3>
                      <p className="text-sm text-muted-foreground">{shortcut.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Emergency Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Emergency Contacts
          </CardTitle>
          <CardDescription>For urgent assistance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">Office Support</p>
                  <p className="text-sm text-muted-foreground">General queries</p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="tel:+919876543210">
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </a>
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">Manager</p>
                  <p className="text-sm text-muted-foreground">Escalations</p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="tel:+919876543211">
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </a>
              </Button>
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">Technical Help</p>
                  <p className="text-sm text-muted-foreground">App issues</p>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="tel:+919876543212">
                  <Phone className="h-4 w-4 mr-2" />
                  Call
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
