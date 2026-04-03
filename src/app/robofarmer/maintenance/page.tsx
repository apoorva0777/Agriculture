'use client';
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Wrench, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Activity,
  Droplets,
  Zap,
  Gauge,
  Plus,
  Calendar
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';

const translations = {
  en: {
    maintenance: "Maintenance",
    maintenanceHistory: "Maintenance History",
    upcomingMaintenance: "Upcoming Maintenance",
    lastMaintenance: "Last Maintenance",
    nextScheduled: "Next Scheduled",
    component: "Component",
    status: "Status",
    date: "Date",
    description: "Description",
    oilChange: "Oil Change",
    filters: "Filters",
    battery: "Battery Check",
    tires: "Tire Inspection",
    blades: "Blade Sharpening",
    sparkPlugs: "Spark Plugs",
    completed: "Completed",
    pending: "Pending",
    overdue: "Overdue",
    scheduleService: "Schedule Service",
    addMaintenance: "Add Maintenance Log",
    criticalAlert: "Critical Alert",
    healthy: "Healthy",
    dueForService: "Due for Service",
  },
  es: {
    maintenance: "रखरखाव",
    maintenanceHistory: "रखरखाव इतिहास",
    upcomingMaintenance: "आने वाला रखरखाव",
    lastMaintenance: "अंतिम रखरखाव",
    nextScheduled: "अगला निर्धारित",
    component: "घटक",
    status: "स्थिति",
    date: "तारीख",
    description: "विवरण",
    oilChange: "तेल बदलना",
    filters: "फिल्टर",
    battery: "बैटरी जांच",
    tires: "टायर निरीक्षण",
    blades: "ब्लेड तेज करना",
    sparkPlugs: "स्पार्क प्लग",
    completed: "पूर्ण",
    pending: "लंबित",
    overdue: "देरी से",
    scheduleService: "सेवा निर्धारित करें",
    addMaintenance: "रखरखाव लॉग जोड़ें",
    criticalAlert: "महत्वपूर्ण चेतावनी",
    healthy: "स्वस्थ",
    dueForService: "सेवा के लिए देय",
  }
};

interface MaintenanceLog {
  id: string;
  component: string;
  description: string;
  date: string;
  status: 'Completed' | 'Pending' | 'Overdue';
  nextDue: string;
}

export default function MaintenancePage() {
  const searchParams = useSearchParams();
  const currentLang = searchParams.get('lang') || 'en';
  const t = translations[currentLang as keyof typeof translations] || translations.en;

  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([
    {
      id: '1',
      component: 'Oil Change',
      description: 'Regular oil change and filter replacement',
      date: '2026-03-10',
      status: 'Completed',
      nextDue: '2026-06-10'
    },
    {
      id: '2',
      component: 'Battery Check',
      description: 'Battery health check and voltage testing',
      date: '2026-02-28',
      status: 'Completed',
      nextDue: '2026-05-28'
    },
    {
      id: '3',
      component: 'Tire Inspection',
      description: 'Tire pressure and tread depth inspection',
      date: '2026-03-20',
      status: 'Pending',
      nextDue: '2026-03-25'
    },
    {
      id: '4',
      component: 'Blade Sharpening',
      description: 'Cutting blade sharpening and alignment',
      date: '2026-03-15',
      status: 'Pending',
      nextDue: '2026-03-24'
    }
  ]);

  const [componentHealth] = useState({
    engine: { status: 'Healthy', percentage: 95 },
    hydraulics: { status: 'Healthy', percentage: 92 },
    electrical: { status: 'Due for Service', percentage: 78 },
    wheels: { status: 'Healthy', percentage: 88 },
    sensors: { status: 'Healthy', percentage: 96 },
    battery: { status: 'Healthy', percentage: 85 }
  });

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Completed': return 'bg-green-100 text-green-700 border-green-300';
      case 'Pending': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'Overdue': return 'bg-red-100 text-red-700 border-red-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getHealthColor = (status: string) => {
    if (status.includes('Healthy')) return 'text-green-600 bg-green-50';
    if (status.includes('Due')) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getHealthIcon = (status: string) => {
    if (status.includes('Healthy')) return <CheckCircle2 className="w-5 h-5" />;
    if (status.includes('Due')) return <AlertTriangle className="w-5 h-5" />;
    return <AlertTriangle className="w-5 h-5" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <Card className="bg-gradient-to-r from-orange-600 to-orange-800 text-white shadow-lg mb-6">
          <CardHeader>
            <CardTitle className="text-3xl font-bold flex items-center gap-2">
              <Wrench className="w-8 h-8" />
              {t.maintenance}
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Component Health Overview */}
        <Card className="shadow-lg mb-6">
          <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b">
            <CardTitle>Overall System Health</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {Object.entries(componentHealth).map(([component, data]: any) => (
                <div 
                  key={component}
                  className={`p-4 rounded-lg ${getHealthColor(data.status)}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-sm capitalize">{component}</h3>
                    {getHealthIcon(data.status)}
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div 
                      className={`h-2 rounded-full transition-all ${
                        data.status.includes('Healthy') ? 'bg-green-500' : 'bg-yellow-500'
                      }`}
                      style={{ width: `${data.percentage}%` }}
                    />
                  </div>
                  <p className="text-xs font-semibold">{data.percentage}%</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Critical Alerts */}
        <Card className="shadow-lg mb-6 border-2 border-red-200">
          <CardHeader className="bg-gradient-to-r from-red-100 to-red-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              {t.criticalAlert}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
                <h3 className="font-semibold text-yellow-800 mb-1">Blade Sharpening Due</h3>
                <p className="text-sm text-yellow-700">Cutting efficiency has decreased by 12%. Schedule blade maintenance.</p>
              </div>
              <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
                <h3 className="font-semibold text-yellow-800 mb-1">Tire Pressure Alert</h3>
                <p className="text-sm text-yellow-700">Front left tire pressure below optimal. Check during next maintenance.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Maintenance History */}
        <Card className="shadow-lg mb-6">
          <CardHeader className="bg-gradient-to-r from-purple-100 to-purple-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-6 h-6 text-purple-600" />
              {t.maintenanceHistory}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4">
              {maintenanceLogs.map(log => (
                <div key={log.id} className="border rounded-lg p-4 hover:bg-gray-50 transition">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">{log.component}</h3>
                      <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusColor(log.status)}`}>
                      {log.status}
                    </span>
                  </div>
                  <div className="flex flex-col md:flex-row gap-4 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>Performed: {log.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>Next Due: {log.nextDue}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Maintenance */}
        <Card className="shadow-lg">
          <CardHeader className="bg-gradient-to-r from-green-100 to-green-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <Wrench className="w-6 h-6 text-green-600" />
              {t.upcomingMaintenance}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {maintenanceLogs
                .filter(log => log.status !== 'Completed')
                .map(log => (
                  <div key={log.id} className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-gray-800">{log.component}</h4>
                        <p className="text-sm text-gray-600 mt-1">{log.description}</p>
                        <p className="text-xs text-orange-600 font-semibold mt-2">
                          📅 Due: {log.nextDue}
                        </p>
                      </div>
                      <Button className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg">
                        {t.scheduleService}
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}