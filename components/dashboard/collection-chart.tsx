"use client"

import { useEffect, useState } from "react"
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { getCollectionChartData, type CollectionChartData } from "@/lib/api-client"

const tealColor = "#2dd4bf"
const slateColor = "#475569"

export function CollectionChart() {
  const [chartData, setChartData] = useState<CollectionChartData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getCollectionChartData()
        if (response.success && response.data) {
          setChartData(response.data)
        } else {
          setError(response.error || "Failed to fetch chart data")
        }
      } catch (err) {
        setError("Error fetching chart data")
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchChartData()
  }, [])

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-card-foreground">Monthly Collections</CardTitle>
          <CardDescription>
            Monthly collection vs target overview
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-card-foreground">Monthly Collections</CardTitle>
          <CardDescription>
            Monthly collection vs target overview
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] flex items-center justify-center">
            <p className="text-destructive text-sm">{error}</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="text-card-foreground">Monthly Collections</CardTitle>
        <CardDescription>
          Monthly collection vs target overview
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            collected: {
              label: "Collected",
              color: tealColor,
            },
            target: {
              label: "Target",
              color: slateColor,
            },
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis 
                dataKey="month" 
                stroke="#64748b" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => `₹${(value/100000).toFixed(1)}L`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="target"
                fill={slateColor}
                radius={[4, 4, 0, 0]}
                name="Target"
              />
              <Bar
                dataKey="collected"
                fill={tealColor}
                radius={[4, 4, 0, 0]}
                name="Collected"
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
