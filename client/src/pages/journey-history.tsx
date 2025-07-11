import { useQuery } from "@tanstack/react-query";
import { useState, useRef } from "react";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import type { SiteWithLatestRun, JourneyRun } from "@shared/schema";

interface TimelineEvent {
  id: string;
  siteName: string;
  siteColor: string;
  timestamp: Date;
  status: 'success' | 'failed' | 'warning';
  duration?: number;
  errorMessage?: string;
  x: number; // Position on timeline
}

export default function JourneyHistory() {
  const [selectedPeriod, setSelectedPeriod] = useState("24h");
  const [hoveredEvent, setHoveredEvent] = useState<TimelineEvent | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const timelineRef = useRef<HTMLDivElement>(null);

  const { data: sites, isLoading } = useQuery({
    queryKey: ['/api/sites'],
    refetchInterval: 60000,
  });

  // Generate timeline events for the last 24 hours
  const generateTimelineEvents = (sites: SiteWithLatestRun[]): TimelineEvent[] => {
    const events: TimelineEvent[] = [];
    const now = new Date();
    const startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
    
    sites.forEach(site => {
      // Generate events for each site over 24 hours (every 30 minutes)
      for (let i = 0; i < 48; i++) {
        const eventTime = new Date(startTime.getTime() + i * 30 * 60 * 1000);
        
        // Simulate different outcomes based on site and time
        let status: 'success' | 'failed' | 'warning' = 'success';
        let duration = 10 + Math.random() * 8; // 10-18 seconds
        let errorMessage: string | undefined;
        
        // Add some failures and warnings based on patterns
        if (site.slug === 'coggles' && i % 12 === 0) {
          status = 'failed';
          errorMessage = 'Timeout at Add to Basket stage';
          duration = 0;
        } else if (site.slug === 'dermstore' && i % 8 === 0) {
          status = 'warning';
          duration = 25 + Math.random() * 10; // Slow performance
        } else if (Math.random() < 0.05) {
          status = Math.random() < 0.7 ? 'warning' : 'failed';
          if (status === 'failed') {
            errorMessage = 'Connection timeout';
            duration = 0;
          } else {
            duration = 20 + Math.random() * 15;
          }
        }
        
        const x = ((eventTime.getTime() - startTime.getTime()) / (24 * 60 * 60 * 1000)) * 100;
        
        events.push({
          id: `${site.id}-${i}`,
          siteName: site.name,
          siteColor: site.color,
          timestamp: eventTime,
          status,
          duration: status === 'failed' ? undefined : duration,
          errorMessage,
          x
        });
      }
    });
    
    return events.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  };

  const timelineEvents = sites ? generateTimelineEvents(sites) : [];
  const siteList = sites || [];

  const getTimeLabels = () => {
    const labels = [];
    const now = new Date();
    for (let i = 0; i <= 24; i += 3) {
      const time = new Date(now.getTime() - (24 - i) * 60 * 60 * 1000);
      labels.push({
        label: time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        x: (i / 24) * 100
      });
    }
    return labels;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      default:
        return <Clock className="h-4 w-4 text-slate-500" />;
    }
  };

  const formatDuration = (duration?: number) => {
    if (!duration) return 'N/A';
    return `${duration.toFixed(1)}s`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-thg-darker text-slate-100 p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-slate-700 rounded mb-6 w-64"></div>
          <div className="h-96 bg-slate-800 rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <div className="p-6">
        <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Calendar className="h-6 w-6 text-thg-blue" />
            <h1 className="text-2xl font-bold text-white">Journey History</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-32 bg-slate-800 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24h">Last 24h</SelectItem>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card className="bg-slate-900 border-slate-700">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-white flex items-center space-x-2">
              <Clock className="h-5 w-5 text-thg-blue" />
              <span>Site Performance Timeline - Last 24 Hours</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8" ref={timelineRef}>
              {/* Time Labels */}
              <div className="relative h-6 border-b border-slate-700">
                {getTimeLabels().map((label, index) => (
                  <div
                    key={index}
                    className="absolute transform -translate-x-1/2 text-xs text-slate-400"
                    style={{ left: `${label.x}%` }}
                  >
                    <div className="text-center">
                      <div className="w-px h-3 bg-slate-600 mx-auto mb-1"></div>
                      {label.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* Site Timeline Rows */}
              {siteList.map((site) => {
                const siteEvents = timelineEvents.filter(e => e.siteName === site.name);
                
                return (
                  <div key={site.id} className="relative">
                    <div className="flex items-center mb-2">
                      <div 
                        className="w-4 h-4 rounded-full mr-3 flex-shrink-0"
                        style={{ backgroundColor: site.color }}
                      ></div>
                      <span className="text-white font-medium">{site.name}</span>
                      <span className="text-slate-400 text-sm ml-2">({site.category})</span>
                    </div>
                    
                    {/* Timeline Line */}
                    <div className="relative h-8 bg-slate-800 rounded-lg overflow-hidden">
                      {/* Background line */}
                      <div className="absolute top-1/2 left-0 right-0 h-1 bg-slate-700 transform -translate-y-1/2"></div>
                      
                      {/* Event Points */}
                      {siteEvents.map((event) => (
                        <div
                          key={event.id}
                          className="absolute top-1/2 transform -translate-y-1/2 cursor-pointer"
                          style={{ left: `${event.x}%` }}
                          onMouseEnter={(e) => {
                            setHoveredEvent(event);
                            setMousePosition({ x: e.clientX, y: e.clientY });
                          }}
                          onMouseLeave={() => setHoveredEvent(null)}
                        >
                          <div 
                            className={`w-3 h-3 rounded-full border-2 border-slate-900 transition-all duration-200 ${
                              event.status === 'success' ? 'bg-emerald-500' :
                              event.status === 'failed' ? 'bg-red-500' :
                              'bg-amber-500'
                            } ${hoveredEvent?.id === event.id ? 'scale-150 ring-2 ring-white' : ''}`}
                          ></div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Hover Tooltip */}
            {hoveredEvent && (
              <div className="fixed z-50 bg-slate-800 border border-slate-600 rounded-lg p-4 shadow-xl pointer-events-none"
                   style={{
                     left: `${mousePosition.x + 10}px`,
                     top: `${mousePosition.y - 50}px`,
                     transform: 'translateY(-50%)'
                   }}>
                <div className="flex items-center space-x-2 mb-2">
                  {getStatusIcon(hoveredEvent.status)}
                  <span className="text-white font-medium">{hoveredEvent.siteName}</span>
                </div>
                <div className="text-sm text-slate-300 space-y-1">
                  <div>Time: {hoveredEvent.timestamp.toLocaleTimeString()}</div>
                  <div>Status: <span className={`font-medium ${
                    hoveredEvent.status === 'success' ? 'text-emerald-400' :
                    hoveredEvent.status === 'failed' ? 'text-red-400' :
                    'text-amber-400'
                  }`}>
                    {hoveredEvent.status.charAt(0).toUpperCase() + hoveredEvent.status.slice(1)}
                  </span></div>
                  {hoveredEvent.status === 'success' && (
                    <div>Duration: <span className="text-emerald-400">{formatDuration(hoveredEvent.duration)}</span></div>
                  )}
                  {hoveredEvent.status === 'warning' && (
                    <div>Duration: <span className="text-amber-400">{formatDuration(hoveredEvent.duration)} (slow)</span></div>
                  )}
                  {hoveredEvent.status === 'failed' && hoveredEvent.errorMessage && (
                    <div>Error: <span className="text-red-400">{hoveredEvent.errorMessage}</span></div>
                  )}
                </div>
              </div>
            )}

            {/* Legend */}
            <div className="mt-8 pt-4 border-t border-slate-700">
              <div className="flex items-center space-x-6 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                  <span className="text-slate-400">Success</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-amber-500 rounded-full"></div>
                  <span className="text-slate-400">Warning (Slow)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-slate-400">Failed</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </Layout>
  );
}