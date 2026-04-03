'use client';
import React, { useState } from 'react';
import { Sun, Cloud, CloudRain, Wind, Thermometer, Droplets, Compass, AlertCircle } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useSearchParams } from 'next/navigation';

interface WeatherData {
  location: {
    name: string;
    region: string;
    country: string;
    localtime: string;
    lat: number;
    lon: number;
  };
  current: {
    temp_c: number;
    condition: {
      text: string;
      icon: string;
    };
    wind_kph: number;
    wind_dir: string;
    pressure_mb: number;
    humidity: number;
    feelslike_c: number;
    uv: number;
    precip_mm: number;
  };
  forecast: {
    forecastday: Array<{
      date: string;
      day: {
        maxtemp_c: number;
        mintemp_c: number;
        condition: {
          text: string;
          icon: string;
        };
        daily_chance_of_rain: number;
        avgtemp_c: number;
      };
    }>;
  };
}

const translations = {
  en: {
    weatherPatterns: "Weather Patterns",
    enterLocation: "Enter location or city name",
    searchWeather: "Search Weather",
    currentConditions: "Current Conditions",
    forecastPatterns: "Forecast & Patterns",
    temperature: "Temperature",
    feelsLike: "Feels Like",
    windSpeed: "Wind Speed",
    windDirection: "Direction",
    humidity: "Humidity",
    pressure: "Pressure",
    precipitation: "Precipitation",
    uvIndex: "UV Index",
    location: "Location",
    date: "Date",
    maxTemp: "Max",
    minTemp: "Min",
    avgTemp: "Avg",
    rainChance: "Rain Chance",
    error: "Error",
    loading: "Loading...",
    noData: "No weather data found",
    weatherAnalysis: "Weather Pattern Analysis",
    recommendations: "Agricultural Recommendations",
  },
  es: {
    weatherPatterns: "मौसम पैटर्न",
    enterLocation: "स्थान या शहर का नाम दर्ज करें",
    searchWeather: "मौसम खोजें",
    currentConditions: "वर्तमान स्थिति",
    forecastPatterns: "पूर्वानुमान और पैटर्न",
    temperature: "तापमान",
    feelsLike: "महसूस होता है",
    windSpeed: "हवा की गति",
    windDirection: "दिशा",
    humidity: "नमी",
    pressure: "दबाव",
    precipitation: "वर्षा",
    uvIndex: "यूवी इंडेक्स",
    location: "स्थान",
    date: "तारीख",
    maxTemp: "अधिकतम",
    minTemp: "न्यूनतम",
    avgTemp: "औसत",
    rainChance: "बारिश की संभावना",
    error: "त्रुटि",
    loading: "लोड हो रहा है...",
    noData: "कोई मौसम डेटा नहीं मिला",
    weatherAnalysis: "मौसम पैटर्न विश्लेषण",
    recommendations: "कृषि सिफारिशें",
  }
};

export default function WeatherPatternsPage() {
  const [location, setLocation] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const searchParams = useSearchParams();
  const currentLang = searchParams.get('lang') || 'en';
  
  const t = translations[currentLang as keyof typeof translations] || translations.en;

  const fetchWeatherPatterns = async () => {
    if (!location.trim()) {
      setError('Please enter a location');
      return;
    }

    setLoading(true);
    setError('');
    setWeather(null);

    try {
      const response = await fetch(`/api/weather?city=${encodeURIComponent(location)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch weather data');
      }

      setWeather(data);
    } catch (err) {
      console.error('Error fetching weather:', err);
      setError(`${t.error}: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      fetchWeatherPatterns();
    }
  };

  const getWeatherIcon = (condition: string) => {
    const text = condition.toLowerCase();
    if (text.includes('clear') || text.includes('sunny')) {
      return <Sun className="w-12 h-12 text-yellow-400" />;
    } else if (text.includes('cloud') || text.includes('overcast')) {
      return <Cloud className="w-12 h-12 text-gray-400" />;
    } else if (text.includes('rain')) {
      return <CloudRain className="w-12 h-12 text-blue-400" />;
    }
    return <Wind className="w-12 h-12 text-gray-600" />;
  };

  const getWeatherRecommendations = (weatherData: WeatherData) => {
    const recommendations = [];
    const temp = weatherData.current.temp_c;
    const humidity = weatherData.current.humidity;
    const rainChance = weatherData.forecast.forecastday[0]?.day?.daily_chance_of_rain || 0;

    if (temp > 35) recommendations.push('High temperature - Increase irrigation frequency');
    if (temp < 10) recommendations.push('Low temperature - Reduce watering, watch for frost');
    if (humidity > 80) recommendations.push('High humidity - Monitor for fungal diseases');
    if (humidity < 30) recommendations.push('Low humidity - Increase irrigation');
    if (rainChance > 70) recommendations.push('High rain probability - Delay fertilizer application');
    
    return recommendations.length > 0 ? recommendations : ['Weather conditions are favorable for cultivation'];
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-green-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <Card className="bg-gradient-to-r from-blue-500 to-green-500 text-white shadow-lg mb-6">
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">{t.weatherPatterns}</CardTitle>
            <p className="text-center text-blue-100 mt-2">{t.weatherAnalysis}</p>
          </CardHeader>
        </Card>

        {/* Search Section */}
        <Card className="shadow-lg mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-3">
              <Input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={t.enterLocation}
                className="flex-grow border-2 border-gray-300 rounded-md px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                onClick={fetchWeatherPatterns}
                disabled={loading}
                className="px-6 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:bg-gray-400"
              >
                {loading ? t.loading : t.searchWeather}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6 bg-red-50 border-red-300">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t.error}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Weather Data Display */}
        {weather && (
          <div className="space-y-6">
            {/* Location Info */}
            <Card className="shadow-lg">
              <CardHeader className="bg-blue-50 border-b">
                <CardTitle className="text-xl">
                  📍 {weather.location.name}, {weather.location.region}, {weather.location.country}
                </CardTitle>
                <p className="text-sm text-gray-600 mt-2">{weather.location.localtime}</p>
              </CardHeader>
            </Card>

            {/* Current Conditions */}
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-blue-100 to-blue-50 border-b">
                <CardTitle>{t.currentConditions}</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Main Weather Display */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="mb-4">
                      <img src={weather.current.condition.icon} alt="Weather" className="w-24 h-24" />
                    </div>
                    <div className="text-4xl font-bold mb-2">{Math.round(weather.current.temp_c)}°C</div>
                    <div className="text-lg text-gray-600 capitalize">{weather.current.condition.text}</div>
                  </div>

                  {/* Weather Details Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <Thermometer className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.feelsLike}</span>
                      </div>
                      <div className="text-2xl font-bold">{Math.round(weather.current.feelslike_c)}°C</div>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <Droplets className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.humidity}</span>
                      </div>
                      <div className="text-2xl font-bold">{weather.current.humidity}%</div>
                    </div>

                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <Wind className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.windSpeed}</span>
                      </div>
                      <div className="text-2xl font-bold">{weather.current.wind_kph} km/h</div>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <Compass className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.windDirection}</span>
                      </div>
                      <div className="text-2xl font-bold">{weather.current.wind_dir}</div>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <AlertCircle className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.pressure}</span>
                      </div>
                      <div className="text-2xl font-bold">{weather.current.pressure_mb} mb</div>
                    </div>

                    <div className="bg-red-50 p-4 rounded-lg">
                      <div className="flex items-center text-gray-600 mb-2">
                        <CloudRain className="w-5 h-5 mr-2" />
                        <span className="text-sm">{t.precipitation}</span>
                      </div>
                      <div className="text-2xl font-bold">{weather.current.precip_mm} mm</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 3-Day Forecast */}
            <Card className="shadow-lg">
              <CardHeader className="bg-gradient-to-r from-green-100 to-green-50 border-b">
                <CardTitle>{t.forecastPatterns}</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {weather.forecast.forecastday.map((day, idx) => (
                    <Card key={idx} className="border-2 border-gray-200 hover:border-blue-400 transition">
                      <CardContent className="p-4">
                        <div className="text-center">
                          <p className="font-semibold text-lg mb-3">
                            {new Date(day.date).toLocaleDateString(currentLang === 'es' ? 'hi-IN' : 'en-US', { 
                              weekday: 'short', 
                              month: 'short', 
                              day: 'numeric' 
                            })}
                          </p>
                          <div className="flex justify-center mb-3">
                            <img src={day.day.condition.icon} alt="Weather" className="w-16 h-16" />
                          </div>
                          <p className="text-sm text-gray-600 capitalize mb-3">{day.day.condition.text}</p>
                          
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-gray-600">{t.maxTemp}:</span>
                              <span className="font-bold">{Math.round(day.day.maxtemp_c)}°C</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">{t.minTemp}:</span>
                              <span className="font-bold">{Math.round(day.day.mintemp_c)}°C</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-600">{t.avgTemp}:</span>
                              <span className="font-bold">{Math.round(day.day.avgtemp_c)}°C</span>
                            </div>
                            <div className="flex justify-between bg-blue-50 p-2 rounded">
                              <span className="text-gray-600">{t.rainChance}:</span>
                              <span className="font-bold text-blue-600">{day.day.daily_chance_of_rain}%</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Agricultural Recommendations */}
            <Card className="shadow-lg border-2 border-green-200">
              <CardHeader className="bg-gradient-to-r from-green-200 to-green-100 border-b">
                <CardTitle className="flex items-center">
                  🌾 {t.recommendations}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <ul className="space-y-3">
                  {getWeatherRecommendations(weather).map((rec, idx) => (
                    <li key={idx} className="flex items-start bg-green-50 p-3 rounded-lg border-l-4 border-green-500">
                      <span className="text-green-600 mr-3">✓</span>
                      <span className="text-gray-700">{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        )}

        {/* No Data State */}
        {!weather && !loading && !error && (
          <Card className="shadow-lg text-center py-12">
            <CardContent>
              <Cloud className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">{t.noData}</p>
              <p className="text-gray-400 text-sm mt-2">Enter a location to view weather patterns and agricultural recommendations</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}