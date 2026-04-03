'use client';
import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Calendar, 
  Plus, 
  Trash2, 
  Edit, 
  CheckCircle2, 
  Clock, 
  MapPin,
  AlertCircle
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';

const translations = {
  en: {
    scheduleTasks: "Schedule Tasks",
    upcomingTasks: "Upcoming Tasks",
    completedTasks: "Completed Tasks",
    addNewTask: "Add New Task",
    taskName: "Task Name",
    date: "Date",
    time: "Time",
    location: "Location",
    taskType: "Task Type",
    irrigation: "Irrigation",
    fertilizing: "Fertilizing",
    pestControl: "Pest Control",
    weeding: "Weeding",
    harvesting: "Harvesting",
    addTask: "Add Task",
    cancel: "Cancel",
    noTasks: "No tasks scheduled",
    startTime: "Start Time",
    duration: "Duration",
    priority: "Priority",
    high: "High",
    medium: "Medium",
    low: "Low",
    status: "Status",
    pending: "Pending",
    inProgress: "In Progress",
    completed: "Completed",
  },
  es: {
    scheduleTasks: "कार्य अनुसूची",
    upcomingTasks: "आने वाले कार्य",
    completedTasks: "पूर्ण किए गए कार्य",
    addNewTask: "नया कार्य जोड़ें",
    taskName: "कार्य का नाम",
    date: "तारीख",
    time: "समय",
    location: "स्थान",
    taskType: "कार्य प्रकार",
    irrigation: "सिंचाई",
    fertilizing: "उर्वरक देना",
    pestControl: "कीट नियंत्रण",
    weeding: "निराई",
    harvesting: "कटाई",
    addTask: "कार्य जोड़ें",
    cancel: "रद्द करें",
    noTasks: "कोई कार्य निर्धारित नहीं",
    startTime: "शुरुआत समय",
    duration: "अवधि",
    priority: "प्राथमिकता",
    high: "उच्च",
    medium: "मध्यम",
    low: "निम्न",
    status: "स्थिति",
    pending: "लंबित",
    inProgress: "प्रगति में",
    completed: "पूर्ण",
  }
};

interface Task {
  id: string;
  name: string;
  type: string;
  date: string;
  time: string;
  location: string;
  priority: string;
  status: string;
  duration: number;
}

export default function ScheduleTasksPage() {
  const searchParams = useSearchParams();
  const currentLang = searchParams.get('lang') || 'en';
  const t = translations[currentLang as keyof typeof translations] || translations.en;

  const [tasks, setTasks] = useState<Task[]>([
    {
      id: '1',
      name: 'Irrigation Zone A',
      type: 'Irrigation',
      date: '2026-03-26',
      time: '06:00',
      location: 'Field A',
      priority: 'High',
      status: 'Pending',
      duration: 2
    },
    {
      id: '2',
      name: 'Fertilizer Application',
      type: 'Fertilizing',
      date: '2026-03-27',
      time: '09:00',
      location: 'Field B',
      priority: 'Medium',
      status: 'Pending',
      duration: 3
    }
  ]);

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'Irrigation',
    date: '',
    time: '',
    location: '',
    priority: 'Medium',
    duration: 1
  });

  const handleAddTask = () => {
    if (formData.name && formData.date && formData.time) {
      const newTask: Task = {
        id: Date.now().toString(),
        ...formData,
        status: 'Pending'
      };
      setTasks([...tasks, newTask]);
      setFormData({
        name: '',
        type: 'Irrigation',
        date: '',
        time: '',
        location: '',
        priority: 'Medium',
        duration: 1
      });
      setShowForm(false);
    }
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const updateTaskStatus = (id: string, newStatus: string) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, status: newStatus } : task
    ));
  };

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'High': return 'bg-red-100 text-red-700 border-red-300';
      case 'Medium': return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'Low': return 'bg-green-100 text-green-700 border-green-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Pending': return 'bg-blue-100 text-blue-700';
      case 'In Progress': return 'bg-orange-100 text-orange-700';
      case 'Completed': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const upcomingTasks = tasks.filter(t => t.status !== 'Completed');
  const completedTasks = tasks.filter(t => t.status === 'Completed');

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <Card className="bg-gradient-to-r from-purple-600 to-purple-800 text-white shadow-lg mb-6">
          <CardHeader>
            <CardTitle className="text-3xl font-bold flex items-center gap-2">
              <Calendar className="w-8 h-8" />
              {t.scheduleTasks}
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Add Task Button */}
        <div className="mb-6">
          <Button 
            onClick={() => setShowForm(!showForm)}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            {t.addNewTask}
          </Button>
        </div>

        {/* Add Task Form */}
        {showForm && (
          <Card className="shadow-lg mb-6 border-2 border-green-300">
            <CardHeader className="bg-gradient-to-r from-green-100 to-green-50 border-b">
              <CardTitle>{t.addNewTask}</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.taskName}</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder={t.taskName}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.taskType}</label>
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option>Irrigation</option>
                    <option>Fertilizing</option>
                    <option>Pest Control</option>
                    <option>Weeding</option>
                    <option>Harvesting</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.date}</label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.time}</label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({...formData, time: e.target.value})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.location}</label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder={t.location}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">{t.priority}</label>
                  <select 
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value})}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button 
                  onClick={handleAddTask}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg"
                >
                  {t.addTask}
                </Button>
                <Button 
                  onClick={() => setShowForm(false)}
                  className="bg-gray-400 hover:bg-gray-500 text-white px-6 py-2 rounded-lg"
                >
                  {t.cancel}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Upcoming Tasks */}
        <Card className="shadow-lg mb-6">
          <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b">
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-6 h-6 text-blue-600" />
              {t.upcomingTasks}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {upcomingTasks.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>{t.noTasks}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingTasks.map(task => (
                  <div key={task.id} className="border rounded-lg p-4 hover:bg-gray-50 transition">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">{task.name}</h3>
                        <div className="flex gap-2 mt-2">
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold border ${getPriorityColor(task.priority)}`}>
                            {task.priority}
                          </span>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(task.status)}`}>
                            {task.status}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => deleteTask(task.id)}
                          className="p-2 hover:bg-red-100 rounded-lg text-red-600"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{task.date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{task.time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4" />
                        <span>{task.location}</span>
                      </div>
                      <div>Duration: {task.duration}h</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Completed Tasks */}
        {completedTasks.length > 0 && (
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-green-100 to-green-50 border-b">
              <CardTitle className="flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
                {t.completedTasks}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-3">
                {completedTasks.map(task => (
                  <div key={task.id} className="border rounded-lg p-3 bg-green-50 opacity-75">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-semibold text-gray-700">{task.name}</h3>
                        <p className="text-xs text-gray-600">{task.date} at {task.time}</p>
                      </div>
                      <button 
                        onClick={() => deleteTask(task.id)}
                        className="p-1 hover:bg-red-100 rounded text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}