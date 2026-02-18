"use client"

import { useEffect, useState } from "react"
import {
  Area,
  AreaChart,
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
import { getLoanChartData, type LoanChartData } from "@/lib/api-client"

const tealColor = "#2dd4bf"
const slateColor = "#64748b"

export function LoanChart() {
  const [chartData, setChartData] = useState<LoanChartData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await getLoanChartData()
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
          <CardTitle className="text-card-foreground">Loan Performance</CardTitle>
          <CardDescription>
            Monthly loan status overview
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
          <CardTitle className="text-card-foreground">Loan Performance</CardTitle>
          <CardDescription>
            Monthly loan status overview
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
        <CardTitle className="text-card-foreground">Loan Performance</CardTitle>
        <CardDescription>
          Monthly loan status overview
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            active: {
              label: "Active",
              color: tealColor,
            },
            pending: {
              label: "Pending",
              color: slateColor,
            },
          }}
          className="h-[300px]"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="activeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={tealColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={tealColor} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pendingGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={slateColor} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={slateColor} stopOpacity={0} />
                </linearGradient>
              </defs>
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
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="active"
                stroke={tealColor}
                strokeWidth={2}
                fill="url(#activeGradient)"
                name="Active"
              />
              <Area
                type="monotone"
                dataKey="pending"
                stroke={slateColor}
                strokeWidth={2}
                fill="url(#pendingGradient)"
                name="Pending"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
