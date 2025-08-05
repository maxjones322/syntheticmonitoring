import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Check, X, AlertTriangle } from "lucide-react";
import type { JourneyEvent } from "@shared/schema";

interface JourneyTimelineProps {
  selectedSite: string | null;
}

export default function JourneyTimeline({ selectedSite }: JourneyTimelineProps) {
  const { data: events, isLoading } = useQuery<JourneyEvent[]>({
    queryKey: ['/api/journey-events'],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const getTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ago`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <Check className="h-4 w-4 text-white" />;
      case 'failed':
        return <X className="h-4 w-4 text-white" />;
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-white" />;
      default:
        return <X className="h-4 w-4 text-white" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-emerald-500';
      case 'failed':
        return 'bg-red-500';
      case 'warning':
        return 'bg-amber-500';
      default:
        return 'bg-slate-500';
    }
  };

  const getBadgeVariant = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-emerald-500/20 text-emerald-500';
      case 'failed':
        return 'bg-red-500/20 text-red-500';
      case 'warning':
        return 'bg-amber-500/20 text-amber-500';
      default:
        return 'bg-slate-500/20 text-slate-500';
    }
  };

  const filteredEvents = events?.filter((event: JourneyEvent) => 
    selectedSite === null || selectedSite === 'all' || event.siteSlug === selectedSite
  ) || [];

  return (
    <div className="xl:col-span-2">
      <Card className="bg-slate-900 border-slate-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-white">Journey Timeline</CardTitle>
            <Select defaultValue="all">
              <SelectTrigger className="w-32 bg-slate-800 border-slate-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sites</SelectItem>
                <SelectItem value="lookfantastic">Lookfantastic</SelectItem>
                <SelectItem value="myprotein">Myprotein</SelectItem>
                <SelectItem value="coggles">Coggles</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-slate-700 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-slate-700 rounded mb-2"></div>
                    <div className="h-3 bg-slate-700 rounded mb-2"></div>
                    <div className="flex space-x-2">
                      {Array.from({ length: 4 }).map((_, j) => (
                        <div key={j} className="h-6 w-16 bg-slate-700 rounded"></div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEvents.map((event: JourneyEvent) => (
                <div key={event.id} className="flex items-start space-x-4">
                  <div className={`flex-shrink-0 w-8 h-8 ${getStatusColor(event.status)} rounded-full flex items-center justify-center`}>
                    {getStatusIcon(event.status)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-white font-medium">{event.title}</h4>
                        <p className={`text-sm ${
                          event.status === 'failed' ? 'text-red-400' :
                          event.status === 'warning' ? 'text-amber-400' :
                          'text-slate-400'
                        }`}>
                          {event.description}
                        </p>
                      </div>
                      <span className="text-slate-400 text-sm">{getTimeAgo(event.timestamp)}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {event.stages.map((stage, index) => (
                        <Badge
                          key={index}
                          className={`px-2 py-1 text-xs rounded ${getBadgeVariant(stage.status)}`}
                        >
                          {stage.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
              
              {filteredEvents.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-slate-400">No recent journey events</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
