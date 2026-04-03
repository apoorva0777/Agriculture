'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell as RechartsTooltip, Cell } from 'recharts'
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import { Thermometer, Droplet, Sun, Wind, Zap, MapPin, TrendingUp, ShieldCheck, Leaf, Users, AlertTriangle, BookOpen } from 'lucide-react'

export default function CropDashboard() {
  const [cropData, setCropData] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recommendation, setRecommendation] = useState<any | null>(null)
  const [waterConsumption, setWaterConsumption] = useState<any | null>(null)
  const [electricConsumption, setElectricConsumption] = useState<any | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const sanitizedCrop = cropData.trim()
    if (!sanitizedCrop) {
      setError('Please enter a crop name.')
      return
    }

    setLoading(true)
    setError(null)
    setRecommendation(null)
    try {
      const response = await fetch('/api/dashboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ cropData: sanitizedCrop }),
      })


      if (!response.ok) {
        throw new Error('Failed to get crop recommendations')
      }
      const data = await response.json()
      setRecommendation(data.recommendation)
      console.log(data.recommendation)

      const waterResponse = await fetch(`/api/water-consumption?crop=${encodeURIComponent(sanitizedCrop)}`)
      if (waterResponse.ok) {
        const waterData = await waterResponse.json()
        setWaterConsumption(waterData)
        console.log(waterData)
      }

      const electricResponse = await fetch(`/api/electric-consumption?crop=${encodeURIComponent(sanitizedCrop)}`)
      if (electricResponse.ok) {
        const electricData = await electricResponse.json()
        setElectricConsumption(electricData)
        console.log(electricData)
      }


    } catch (err) {
      console.error('Error:', err)
      setError('Failed to get crop recommendations. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const parseRecommendation = (text: string): Record<string, string> => {
    const parsed: Record<string, string> = {}
    const sectionRegex = /(?:^|\n)(?:#{1,3}\s*)?(?:\d+\.\s*)?([^:\n]+):\s*\n([\s\S]*?)(?=\n(?:#{1,3}\s*)?(?:\d+\.\s*)?[^:\n]{2,80}:\s*\n|$)/g

    let match: RegExpExecArray | null
    while ((match = sectionRegex.exec(text)) !== null) {
      const key = match[1].trim().replace(/\*/g, '')
      const value = match[2]
        .replace(/\*/g, '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n')

      parsed[key] = value
    }

    if (Object.keys(parsed).length === 0) {
      parsed['AI Generated Tips'] = text
    }

    return parsed
  }

  const getCleanValue = (value?: string) => (value ? value.replace(/\r/g, '').replace(/\*/g, '').trim() : '')

  const getDisplayValue = (value?: string) => getCleanValue(value) || 'Not available'

  const getRiskValue = (value?: string) => {
    const matched = getCleanValue(value).match(/\d+/)
    return matched ? Number(matched[0]) : 0
  }

  const getLines = (value?: string) => {
    const cleaned = getCleanValue(value)
    if (!cleaned) return []

    const lines = cleaned
      .split('\n')
      .map((line) => line.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)

    if (lines.length > 1) return lines

    return cleaned
      .split(/;\s+|(?<=\.)\s+(?=[A-Z])/)
      .map((line) => line.trim())
      .filter(Boolean)
  }

  const renderFormattedList = (value?: string) => {
    const items = getLines(value)

    if (!items.length) {
      return <p className="text-sm text-muted-foreground">Not available</p>
    }

    return (
      <ul className="space-y-2">
        {items.map((item, index) => (
          <li
            key={`${item}-${index}`}
            className="rounded-md border border-emerald-100 bg-emerald-50/60 px-3 py-2 text-sm leading-relaxed"
          >
            {item}
          </li>
        ))}
      </ul>
    )
  }

  const renderWaterConsumptionInfo = () => {
    if (Array.isArray(waterConsumption) && waterConsumption.length > 0) {
      return (
        <ul className="space-y-2">
          {waterConsumption.map((entry: any, index: number) => {
            const stage = getDisplayValue(entry?.growth_stage ? String(entry.growth_stage) : undefined)
            const rawValue = entry?.water_consumption ?? entry?.water_requirement ?? entry?.value
            const unit = entry?.unit ? String(entry.unit) : 'mm'

            return (
              <li
                key={`${stage}-${index}`}
                className="rounded-md border border-blue-100 bg-blue-50/60 px-3 py-2"
              >
                <p className="text-xs uppercase tracking-wide text-blue-700">{stage}</p>
                <p className="text-sm font-semibold text-slate-800">
                  {rawValue !== undefined && rawValue !== null ? `${rawValue} ${unit}` : 'Not available'}
                </p>
              </li>
            )
          })}
        </ul>
      )
    }

    if (waterConsumption && typeof waterConsumption === 'object') {
      const pairs = Object.entries(waterConsumption as Record<string, unknown>)
      if (pairs.length > 0) {
        return (
          <ul className="space-y-2">
            {pairs.map(([key, value]) => (
              <li key={key} className="rounded-md border border-blue-100 bg-blue-50/60 px-3 py-2 text-sm">
                <span className="font-semibold text-slate-700">{key.replace(/_/g, ' ')}: </span>
                <span className="text-slate-800">{String(value)}</span>
              </li>
            ))}
          </ul>
        )
      }
    }

    return renderFormattedList(parsedRecommendation?.['Water Consumption'])
  }

  const parsedRecommendation = recommendation ? parseRecommendation(recommendation) : null

  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-4xl font-bold mb-6">Crop Dashboard</h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Enter Crop Data</CardTitle>
          <CardDescription>Get personalized recommendations for your crop</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col space-y-4">
            <div className="flex space-x-2">
              <Input
                placeholder="Enter crop name..."
                value={cropData}
                onChange={(e) => setCropData(e.target.value)}
                required
                className="flex-grow"
              />
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button type="submit" disabled={loading} className="bg-green-500 hover:bg-green-600">
                      {loading ? 'Loading...' : 'Get Recommendations'}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Click to get personalized crop recommendations</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </form>
          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(12)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-[250px]" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-[200px] w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : parsedRecommendation ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Thermometer className="mr-2" /> Best Conditions for Crop</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['Best Conditions for Crop'])}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><TrendingUp className="mr-2" /> Current Price in Market</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-2xl font-bold leading-snug whitespace-pre-line">
                  {getDisplayValue(parsedRecommendation['Current Price in Market'])}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Sun className="mr-2" /> Best Weather</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="rounded-md bg-slate-50 p-3 text-sm leading-relaxed whitespace-pre-line">
                {getDisplayValue(parsedRecommendation['Best Weather'])}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Droplet className="mr-2" /> pH Level</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="rounded-md bg-slate-50 p-3 text-sm leading-relaxed whitespace-pre-line">
                {getDisplayValue(parsedRecommendation['pH Level'])}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><ShieldCheck className="mr-2" /> Tips to Protect</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['Tips to Protect'])}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Droplet className="mr-2" /> Water Consumption</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="chart">
                <TabsList>
                  <TabsTrigger value="chart">Chart</TabsTrigger>
                  <TabsTrigger value="info">Info</TabsTrigger>
                </TabsList>
                <TabsContent value="chart">
                  {waterConsumption && Array.isArray(waterConsumption) ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={waterConsumption}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="growth_stage" />
                        <YAxis />
                        {/* <Tooltip /> */}
                        <Legend />
                        <Bar dataKey="water_consumption" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>Water consumption data is not available in chart format.</p>
                  )}
                </TabsContent>
                <TabsContent value="info">
                  {renderWaterConsumptionInfo()}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Zap className="mr-2" /> Electric Consumption</CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="chart">
                <TabsList>
                  <TabsTrigger value="chart">Chart</TabsTrigger>
                  <TabsTrigger value="info">Info</TabsTrigger>
                </TabsList>
                <TabsContent value="chart">
                  {electricConsumption && Array.isArray(electricConsumption) ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={electricConsumption}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="percentage"
                        >
                          {electricConsumption.map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'][index % 4]} />
                          ))}
                        </Pie>
                        {/* <Tooltip /> */}
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>Electric consumption data is not available in chart format.</p>
                  )}
                </TabsContent>
                <TabsContent value="info">
                  {renderFormattedList(parsedRecommendation['Electric Consumption'])}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><MapPin className="mr-2" /> Best Places to Grow in India</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['Best Places to Grow in India'])}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Leaf className="mr-2" /> AI Generated Tips</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['AI Generated Tips'])}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><Users className="mr-2" /> Top Consumers</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['Top Consumers'])}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><AlertTriangle className="mr-2" /> Percentage of Risk</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="text-2xl font-bold mb-2 whitespace-pre-line">
                  {getDisplayValue(parsedRecommendation['Percentage of Risk'])}
                </p>
                <Progress value={getRiskValue(parsedRecommendation['Percentage of Risk'])} className="mt-2" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center"><BookOpen className="mr-2" /> Blog Cards</CardTitle>
            </CardHeader>
            <CardContent>
              {renderFormattedList(parsedRecommendation['Blog Cards'])}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}