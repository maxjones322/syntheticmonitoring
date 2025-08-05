import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import Layout from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Clock, CheckCircle, User, Calendar, Timer, AlertCircle, RotateCcw } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import type { Incident } from "@shared/schema";

export default function Incidents() {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const queryClient = useQueryClient();

  const { data: incidents, isLoading, refetch } = useQuery({
    queryKey: ['/api/incidents'],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const checkIncidentsMutation = useMutation({
    mutationFn: () => apiRequest('/api/incidents/check', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/incidents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
    }
  });

  const updateIncidentMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Partial<Incident> }) =>
      apiRequest(`/api/incidents/${id}`, { method: 'PATCH', body: updates }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/incidents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/metrics'] });
      setSelectedIncident(null);
    }
  });

  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case 'critical':
        return { color: 'bg-red-500 text-white', icon: AlertTriangle, label: 'Critical' };
      case 'high':
        return { color: 'bg-orange-500 text-white', icon: AlertCircle, label: 'High' };
      case 'medium':
        return { color: 'bg-yellow-500 text-black', icon: AlertTriangle, label: 'Medium' };
      case 'low':
        return { color: 'bg-blue-500 text-white', icon: AlertCircle, label: 'Low' };
      default:
        return { color: 'bg-slate-500 text-white', icon: AlertTriangle, label: 'Unknown' };
    }
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'open':
        return { color: 'bg-red-500 text-white', icon: AlertTriangle, label: 'Open' };
      case 'investigating':
        return { color: 'bg-yellow-500 text-black', icon: Clock, label: 'Investigating' };
      case 'resolved':
        return { color: 'bg-green-500 text-white', icon: CheckCircle, label: 'Resolved' };
      default:
        return { color: 'bg-slate-500 text-white', icon: AlertTriangle, label: 'Unknown' };
    }
  };

  const formatDuration = (minutes: number | null) => {
    if (!minutes) return 'Ongoing';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const handleResolveIncident = (incident: Incident) => {
    const resolvedAt = new Date();
    const duration = incident.startedAt 
      ? Math.floor((resolvedAt.getTime() - new Date(incident.startedAt).getTime()) / 60000)
      : null;

    updateIncidentMutation.mutate({
      id: incident.id,
      updates: {
        status: 'resolved',
        resolvedAt,
        duration,
        resolution: 'Issue resolved through monitoring dashboard'
      }
    });
  };

  const handleUpdateStatus = (incident: Incident, status: 'investigating' | 'resolved') => {
    updateIncidentMutation.mutate({
      id: incident.id,
      updates: { status }
    });
  };

  const activeIncidents = incidents?.filter((incident: Incident) => incident.status === 'open') || [];
  const recentIncidents = incidents?.slice(0, 10) || [];

  if (isLoading) {
    return (
      <Layout>
        <div className="p-6">
          <div className="mb-6">
            <div className="h-8 bg-slate-700 rounded mb-4 w-64"></div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="bg-slate-900 border-slate-700">
                  <CardContent className="p-6">
                    <div className="h-6 bg-slate-700 rounded mb-4"></div>
                    <div className="h-4 bg-slate-700 rounded mb-2"></div>
                    <div className="h-4 bg-slate-700 rounded"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-white">Incident Management</h1>
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => checkIncidentsMutation.mutate()}
              disabled={checkIncidentsMutation.isPending}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Check for New Incidents
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Active Incidents Alert */}
        {activeIncidents.length > 0 && (
          <Card className="bg-red-900/20 border-red-500/50 mb-6">
            <CardContent className="p-4">
              <div className="flex items-center">
                <AlertTriangle className="w-5 h-5 text-red-500 mr-3" />
                <div>
                  <h3 className="text-red-400 font-semibold">
                    {activeIncidents.length} Active Incident{activeIncidents.length > 1 ? 's' : ''}
                  </h3>
                  <p className="text-red-300 text-sm">
                    Immediate attention required for ongoing issues
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Incidents List */}
        <div className="grid grid-cols-1 gap-4">
          {recentIncidents.map((incident: Incident) => {
            const severityConfig = getSeverityConfig(incident.severity);
            const statusConfig = getStatusConfig(incident.status);

            return (
              <Card 
                key={incident.id} 
                className={`bg-slate-900 border-slate-700 cursor-pointer hover:bg-slate-800 transition-colors ${
                  incident.status === 'open' ? 'border-red-500/30' : ''
                }`}
                onClick={() => setSelectedIncident(incident)}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <Badge className={severityConfig.color}>
                          <severityConfig.icon className="w-3 h-3 mr-1" />
                          {severityConfig.label}
                        </Badge>
                        <Badge className={statusConfig.color}>
                          <statusConfig.icon className="w-3 h-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </div>
                      
                      <h3 className="text-lg font-semibold text-white mb-2">
                        {incident.title}
                      </h3>
                      
                      {incident.description && (
                        <p className="text-slate-400 mb-3">
                          {incident.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div className="flex items-center text-slate-400">
                          <Calendar className="w-4 h-4 mr-2" />
                          <span>Started {getTimeAgo(incident.startedAt)}</span>
                        </div>
                        
                        <div className="flex items-center text-slate-400">
                          <Timer className="w-4 h-4 mr-2" />
                          <span>Duration: {formatDuration(incident.duration)}</span>
                        </div>

                        {incident.affectedStage && (
                          <div className="flex items-center text-slate-400">
                            <AlertTriangle className="w-4 h-4 mr-2" />
                            <span>Stage: {incident.affectedStage.replace('-', ' ')}</span>
                          </div>
                        )}

                        {incident.assignedTo && (
                          <div className="flex items-center text-slate-400">
                            <User className="w-4 h-4 mr-2" />
                            <span>Assigned: {incident.assignedTo}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {incident.status === 'open' && (
                      <div className="flex space-x-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdateStatus(incident, 'investigating');
                          }}
                        >
                          Investigate
                        </Button>
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleResolveIncident(incident);
                          }}
                        >
                          Resolve
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* No Incidents Message */}
        {!incidents || incidents.length === 0 ? (
          <Card className="bg-slate-900 border-slate-700">
            <CardContent className="p-12 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">
                No Incidents Found
              </h3>
              <p className="text-slate-400">
                All systems are running smoothly. Great job!
              </p>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </Layout>
  );
}