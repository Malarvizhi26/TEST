"use client"

import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard/dashboard-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Building2,
  Bell,
  Shield,
  Database,
  Mail,
  CreditCard,
  Globe,
  Save,
} from "lucide-react"
import {
  getSettings,
  updateSettings,
  SystemSettings,
} from "@/lib/api-client"

export default function SettingsPage() {
  const [settings, setSettings] = useState<SystemSettings>({
    companyName: "",
    companyEmail: "",
    companyPhone: "",
    companyAddress: "",
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: false,
    loanAlerts: true,
    paymentReminders: true,
    overdueAlerts: true,
    defaultInterestRate: "12.5",
    maxLoanAmount: "5000000",
    minLoanAmount: "10000",
    processingFee: "2",
    lateFee: "500",
    gracePeriod: "5",
    twoFactorAuth: false,
    sessionTimeout: "30",
    passwordExpiry: "90",
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    setLoading(true)
    setError("")
    
    try {
      const result = await getSettings()
      if (result.success && result.data) {
        setSettings({
          companyName: result.data.companyName || "",
          companyEmail: result.data.companyEmail || "",
          companyPhone: result.data.companyPhone || "",
          companyAddress: result.data.companyAddress || "",
          emailNotifications: result.data.emailNotifications ?? true,
          smsNotifications: result.data.smsNotifications ?? true,
          pushNotifications: result.data.pushNotifications ?? false,
          loanAlerts: result.data.loanAlerts ?? true,
          paymentReminders: result.data.paymentReminders ?? true,
          overdueAlerts: result.data.overdueAlerts ?? true,
          defaultInterestRate: result.data.defaultInterestRate || "12.5",
          maxLoanAmount: result.data.maxLoanAmount || "5000000",
          minLoanAmount: result.data.minLoanAmount || "10000",
          processingFee: result.data.processingFee || "2",
          lateFee: result.data.lateFee || "500",
          gracePeriod: result.data.gracePeriod || "5",
          twoFactorAuth: result.data.twoFactorAuth ?? false,
          sessionTimeout: result.data.sessionTimeout || "30",
          passwordExpiry: result.data.passwordExpiry || "90",
        })
      } else {
        setError(result.error || "Failed to load settings")
      }
    } catch (err) {
      setError("Error loading settings")
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (category: string) => {
    setSaving(true)
    setError("")
    setSuccess("")
    
    try {
      const result = await updateSettings(settings)
      if (result.success) {
        setSuccess("Settings updated successfully")
        setTimeout(() => setSuccess(""), 3000)
      } else {
        setError(result.error || "Failed to update settings")
      }
    } catch (err) {
      setError("Error updating settings")
    } finally {
      setSaving(false)
    }
  }

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="flex flex-col min-h-screen">
      <DashboardHeader />

      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Manage system and application settings
          </p>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-4">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="mb-4">
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-32" />
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
              <CardContent className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="grid gap-4 md:grid-cols-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        ) : (
          <Tabs defaultValue="company">
          <TabsList className="flex-wrap">
            <TabsTrigger value="company" className="gap-2">
              <Building2 className="h-4 w-4" />
              Company
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2">
              <Bell className="h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="loan" className="gap-2">
              <CreditCard className="h-4 w-4" />
              Loan Settings
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-2">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="company" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Company Information</CardTitle>
                <CardDescription>Update your company details and branding</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input
                      id="companyName"
                      value={settings.companyName}
                      onChange={(e) => updateSetting('companyName', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyEmail">Email Address</Label>
                    <Input
                      id="companyEmail"
                      type="email"
                      value={settings.companyEmail}
                      onChange={(e) => updateSetting('companyEmail', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="companyPhone">Phone Number</Label>
                    <Input
                      id="companyPhone"
                      value={settings.companyPhone}
                      onChange={(e) => updateSetting('companyPhone', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Select defaultValue="ist">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ist">IST (UTC+5:30)</SelectItem>
                        <SelectItem value="utc">UTC</SelectItem>
                        <SelectItem value="est">EST (UTC-5)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="companyAddress">Address</Label>
                  <Textarea
                    id="companyAddress"
                    value={settings.companyAddress}
                    onChange={(e) => updateSetting('companyAddress', e.target.value)}
                    rows={3}
                  />
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => handleSave('company')} disabled={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Regional Settings</CardTitle>
                <CardDescription>Configure regional preferences</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label>Currency</Label>
                    <Select defaultValue="inr">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="inr">INR (₹)</SelectItem>
                        <SelectItem value="usd">USD ($)</SelectItem>
                        <SelectItem value="eur">EUR (€)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Date Format</Label>
                    <Select defaultValue="dd-mm-yyyy">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dd-mm-yyyy">DD-MM-YYYY</SelectItem>
                        <SelectItem value="mm-dd-yyyy">MM-DD-YYYY</SelectItem>
                        <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Language</Label>
                    <Select defaultValue="en">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="hi">Hindi</SelectItem>
                        <SelectItem value="mr">Marathi</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Notification Channels</CardTitle>
                <CardDescription>Configure how you receive notifications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Email Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive notifications via email</p>
                  </div>
                  <Switch checked={settings.emailNotifications} onCheckedChange={(checked) => updateSetting('emailNotifications', checked)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">SMS Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive notifications via SMS</p>
                  </div>
                  <Switch checked={settings.smsNotifications} onCheckedChange={(checked) => updateSetting('smsNotifications', checked)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Push Notifications</Label>
                    <p className="text-sm text-muted-foreground">Receive browser push notifications</p>
                  </div>
                  <Switch checked={settings.pushNotifications} onCheckedChange={(checked) => updateSetting('pushNotifications', checked)} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Alert Preferences</CardTitle>
                <CardDescription>Choose which alerts you want to receive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Loan Application Alerts</Label>
                    <p className="text-sm text-muted-foreground">New applications and status updates</p>
                  </div>
                  <Switch checked={settings.loanAlerts} onCheckedChange={(checked) => updateSetting('loanAlerts', checked)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Payment Reminders</Label>
                    <p className="text-sm text-muted-foreground">Upcoming EMI due date reminders</p>
                  </div>
                  <Switch checked={settings.paymentReminders} onCheckedChange={(checked) => updateSetting('paymentReminders', checked)} />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Overdue Alerts</Label>
                    <p className="text-sm text-muted-foreground">Alerts for overdue payments</p>
                  </div>
                  <Switch checked={settings.overdueAlerts} onCheckedChange={(checked) => updateSetting('overdueAlerts', checked)} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="loan" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Default Loan Parameters</CardTitle>
                <CardDescription>Set default values for new loan applications</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="defaultRate">Default Interest Rate (%)</Label>
                    <Input
                      id="defaultRate"
                      type="number"
                      step="0.1"
                      value={settings.defaultInterestRate}
                      onChange={(e) => updateSetting('defaultInterestRate', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="processingFee">Processing Fee (%)</Label>
                    <Input
                      id="processingFee"
                      type="number"
                      step="0.1"
                      value={settings.processingFee}
                      onChange={(e) => updateSetting('processingFee', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="minAmount">Minimum Loan Amount (₹)</Label>
                    <Input
                      id="minAmount"
                      type="number"
                      value={settings.minLoanAmount}
                      onChange={(e) => updateSetting('minLoanAmount', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxAmount">Maximum Loan Amount (₹)</Label>
                    <Input
                      id="maxAmount"
                      type="number"
                      value={settings.maxLoanAmount}
                      onChange={(e) => updateSetting('maxLoanAmount', e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={() => handleSave('loan')} disabled={saving}>
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Settings</CardTitle>
                <CardDescription>Configure payment related settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="gracePeriod">Grace Period (days)</Label>
                    <Input
                      id="gracePeriod"
                      type="number"
                      value={settings.gracePeriod}
                      onChange={(e) => updateSetting('gracePeriod', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Days allowed after due date</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lateFee">Late Payment Fee (₹)</Label>
                    <Input
                      id="lateFee"
                      type="number"
                      value={settings.lateFee}
                      onChange={(e) => updateSetting('lateFee', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Fee charged for late payments</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Modes</Label>
                    <Select defaultValue="all">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Modes</SelectItem>
                        <SelectItem value="digital">Digital Only</SelectItem>
                        <SelectItem value="cash">Cash Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Authentication Settings</CardTitle>
                <CardDescription>Configure security and authentication options</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">Require 2FA for all admin users</p>
                  </div>
                  <Switch checked={settings.twoFactorAuth} onCheckedChange={(checked) => updateSetting('twoFactorAuth', checked)} />
                </div>
                <Separator />
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="sessionTimeout">Session Timeout (minutes)</Label>
                    <Input
                      id="sessionTimeout"
                      type="number"
                      value={settings.sessionTimeout}
                      onChange={(e) => updateSetting('sessionTimeout', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Auto logout after inactivity</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="passwordExpiry">Password Expiry (days)</Label>
                    <Input
                      id="passwordExpiry"
                      type="number"
                      value={settings.passwordExpiry}
                      onChange={(e) => updateSetting('passwordExpiry', e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">Force password change interval</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data & Backup</CardTitle>
                <CardDescription>Manage data backup and export settings</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Database className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Automatic Backups</p>
                      <p className="text-sm text-muted-foreground">Daily backups at 2:00 AM IST</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => alert('Backup configuration coming soon!')}>Configure</Button>
                </div>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Globe className="h-8 w-8 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Export All Data</p>
                      <p className="text-sm text-muted-foreground">Download complete system data</p>
                    </div>
                  </div>
                  <Button variant="outline" onClick={() => alert('Data export coming soon!')}>Export</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        )}
      </main>
    </div>
  )
}
