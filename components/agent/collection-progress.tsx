"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { getCollectionProgress } from "@/lib/api-client"

export function CollectionProgress() {
  const [progressData, setProgressData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const response = await getCollectionProgress()
        if (response.success && response.data) {
          setProgressData(response.data)
        }
      } catch (error) {
        console.error('Error fetching progress:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchProgress()
  }, [])

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold text-card-foreground">Weekly Progress</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-secondary rounded"></div>
            <div className="h-2 bg-secondary rounded"></div>
            <div className="space-y-3">
              {[1,2,3,4].map(i => <div key={i} className="h-8 bg-secondary rounded"></div>)}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const weeklyData = progressData?.dailyProgress || []
  const totalCollected = progressData?.weeklyCollected || 0
  const totalTarget = progressData?.weeklyTarget || 1
  const overallProgress = Math.round((totalCollected / totalTarget) * 100)

  return (
    <Card className="bg-card border-border h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-card-foreground">Weekly Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="p-4 rounded-lg bg-secondary/30">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">Overall Progress</span>
            <span className="text-sm font-bold text-card-foreground">{overallProgress}%</span>
          </div>
          <Progress value={overallProgress} className="h-3 mb-2" />
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>₹{(totalCollected / 1000).toFixed(1)}K collected</span>
            <span>₹{(totalTarget / 1000).toFixed(1)}K target</span>
          </div>
        </div>

        <div className="space-y-3">
          {weeklyData.map((day: any, index: number) => {
            const progress = day.target > 0 ? Math.round((day.collected / day.target) * 100) : 0
            const isToday = index === new Date().getDay() - 1
            return (
              <div key={day.day} className={`p-3 rounded-lg transition-colors ${
                isToday ? "bg-accent/10 border border-accent/30" : "bg-secondary/20"
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-medium ${
                    isToday ? "text-accent" : "text-muted-foreground"
                  }`}>
                    {day.day} {isToday && "(Today)"}
                  </span>
                  <span className="text-sm font-semibold text-card-foreground">
                    ₹{(day.collected / 1000).toFixed(1)}K / ₹{(day.target / 1000).toFixed(1)}K
                  </span>
                </div>
                <Progress 
                  value={progress} 
                  className={`h-2 ${progress >= 100 ? "[&>div]:bg-green-500" : ""}`} 
                />
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-muted-foreground">{progress}% complete</span>
                  {progress >= 100 && <span className="text-xs text-green-600 font-medium">Target achieved!</span>}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
