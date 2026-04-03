'use client';
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { 
  Activity, 
  Battery, 
  Signal, 
  Droplets, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  Zap 
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';

const translations = {
  en: {
    robofarmerStatus: "RoboFarmer Status",
    systemStatus: "System Status",
    operational: "Operational",
    batteryLevel: "Battery Level",
    signalStrength: "Signal Strength",
    waterTankLevel: "Water Tank Level",
    currentTask: "Current Task",
    lastUpdate: "Last Update",
    errorLog: "Error Log",
    noErrors: "No errors detected",
    gpsLocation: "GPS Location",
    workingHours: "Working Hours Today",
    coveredArea: "Covered Area",
    efficiency: "Efficiency",
    noActiveTask: "No active task",
    allSystems: "All systems operational",
  },
  es: {
    robofarmerStatus: "रोबोफार्मर स्थिति",
    systemStatus: "सिस्टम स्थिति",
    operational: "संचालनशील",
    batteryLevel: "बैटरी स्तर",
    signalStrength: "सिग्नल शक्ति",
    waterTankLevel: "जल टैंक स्तर",
    currentTask: "वर्तमान कार्य",
    lastUpdate: "अंतिम अपडेट",
    errorLog: "त्रुटि लॉग",
    noErrors: "कोई त्रुटि नहीं",
    gpsLocation: "GPS स्थान",
    workingHours: "आज के कार्य घंटे",
    coveredArea: "कवर किया गया क्षेत्र",
    efficiency: "दक्षता",
    noActiveTask: "कोई सक्रिय कार्य नहीं",
    allSystems: "सभी प्रणालियां संचालनशील हैं",
  }
};

export default function RoboFarmerStatusPage() {
  const searchParams = useSearchParams();
  const currentLang = searchParams.get('lang') || 'en';
  const t = translations[currentLang as keyof typeof translations] || translations.en;

  const [statusData] = useState({
    systemStatus: 'Operational',
    batteryLevel: 87,
    signalStrength: 95,
    waterTankLevel: 72,
    currentTask: 'Irrigation Zone B',
    lastUpdate: new Date().toLocaleTimeString(),
    gpsLocation: '28.7041° N, 77.1025° E',
    workingHours: 6.5,
    coveredArea: 15.3,
    efficiency: 94,
    errors: []
  });

  const StatusIndicator = ({ level, maxLevel = 100, color = 'bg-blue-500' }: any) => (
    <div className="flex items-center gap-2">
      <div className="w-32 bg-gray-200 rounded-full h-2">
        <div 
          className={`${color} h-2 rounded-full transition-all`}
          style={{ width: `${(level / maxLevel) * 100}%` }}
        />
      </div>
      <span className="font-semibold text-sm">{Math.round(level)}%</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <Card className="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg mb-6">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">{t.robofarmerStatus}</CardTitle>
          </CardHeader>
        </Card>

        {/* Main Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* System Status */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-green-100 to-green-50 border-b">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
                {t.systemStatus}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-green-600 mb-2">
                  {statusData.systemStatus}
                </div>
                <p className="text-gray-600">{t.allSystems}</p>
                <div className="mt-4 p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    {t.lastUpdate}: {statusData.lastUpdate}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Current Task */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b">
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-6 h-6 text-blue-600" />
                {t.currentTask}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-4">
                  {statusData.currentTask}
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Working: {statusData.workingHours} hours
                  </p>
                  <p className="text-sm text-gray-600">
                    <Zap className="w-4 h-4 inline mr-2" />
                    Progress: {statusData.efficiency}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sensor Status Grid */}
        <Card className="shadow-lg mb-6">
          <CardHeader className="bg-gradient-to-r from-purple-100 to-purple-50 border-b">
            <CardTitle>Sensor Data & Performance</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Battery */}
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <div className="flex items-center gap-2 mb-3">
                  <Battery className="w-5 h-5 text-yellow-600" />
                  <h3 className="font-semibold text-gray-800">{t.batteryLevel}</h3>
                </div>
                <StatusIndicator level={statusData.batteryLevel} color="bg-yellow-500" />
              </div>

              {/* Signal Strength */}
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-3">
                  <Signal className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-800">{t.signalStrength}</h3>
                </div>
                <StatusIndicator level={statusData.signalStrength} color="bg-blue-500" />
              </div>

              {/* Water Tank */}
              <div className="p-4 bg-cyan-50 rounded-lg border border-cyan-200">
                <div className="flex items-center gap-2 mb-3">
                  <Droplets className="w-5 h-5 text-cyan-600" />
                  <h3 className="font-semibold text-gray-800">{t.waterTankLevel}</h3>
                </div>
                <StatusIndicator level={statusData.waterTankLevel} color="bg-cyan-500" />
              </div>

              {/* Efficiency */}
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-800">{t.efficiency}</h3>
                </div>
                <StatusIndicator level={statusData.efficiency} color="bg-green-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Location & Coverage */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-orange-100 to-orange-50 border-b">
              <CardTitle>{t.gpsLocation}</CardTitle>
            </CardHeader>
            <CardContent className="p-6 text-center">
              <p className="text-lg font-mono text-gray-700 mb-3">
                {statusData.gpsLocation}
              </p>
              <div className="w-full h-40 bg-gray-200 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">📍 Map View</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-indigo-100 to-indigo-50 border-b">
              <CardTitle>{t.coveredArea}</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="text-center">
                <div className="text-4xl font-bold text-indigo-600 mb-2">
                  {statusData.coveredArea}
                </div>
                <p className="text-gray-600 mb-4">hectares today</p>
                <div className="space-y-2 text-left">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Target:</span>
                    <span className="font-semibold">20 hectares</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Remaining:</span>
                    <span className="font-semibold">{(20 - statusData.coveredArea).toFixed(1)} hectares</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Error Log */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-red-100 to-red-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-6 h-6 text-red-600" />
              {t.errorLog}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {statusData.errors.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-2" />
                <p className="text-gray-600">{t.noErrors}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {statusData.errors.map((error, idx) => (
                  <div key={idx} className="p-3 bg-red-50 border-l-4 border-red-500 rounded">
                    <p className="text-red-700 text-sm">{error}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}