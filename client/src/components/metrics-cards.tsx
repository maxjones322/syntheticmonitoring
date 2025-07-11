import { Card, CardContent } from "@/components/ui/card";
import { Check, Clock, AlertTriangle, Globe, TrendingUp, TrendingDown } from "lucide-react";
import type { DashboardMetrics } from "@shared/schema";

interface MetricsCardsProps {
  metrics?: DashboardMetrics;
  isLoading: boolean;
}

export default function MetricsCards({ metrics, isLoading }: MetricsCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="bg-slate-900 border-slate-700 animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-slate-700 rounded mb-2"></div>
              <div className="h-8 bg-slate-700 rounded mb-4"></div>
              <div className="h-4 bg-slate-700 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="bg-slate-900 border-slate-700">
          <CardContent className="p-6 text-center text-slate-400">
            <p>Unable to load metrics</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const metricsConfig = [
    {
      title: "Success Rate",
      value: `${metrics.successRate}%`,
      icon: Check,
      iconBg: "bg-emerald-500/20",
      iconColor: "text-emerald-500",
      valueColor: "text-emerald-500",
      trend: { icon: TrendingUp, value: "+2.1%", color: "text-emerald-500" },
      comparison: "vs last hour"
    },
    {
      title: "Avg Journey Time",
      value: `${metrics.avgJourneyTime}s`,
      icon: Clock,
      iconBg: "bg-blue-500/20",
      iconColor: "text-blue-500",
      valueColor: "text-blue-500",
      trend: { icon: TrendingDown, value: "-0.8s", color: "text-emerald-500" },
      comparison: "vs last hour"
    },
    {
      title: "Active Incidents",
      value: metrics.activeIncidents.toString(),
      icon: AlertTriangle,
      iconBg: "bg-red-500/20",
      iconColor: "text-red-500",
      valueColor: "text-red-500",
      trend: null,
      comparison: metrics.activeIncidents > 0 ? "Dermstore, Coggles" : "All clear"
    },
    {
      title: "Sites Monitored",
      value: metrics.totalSites.toString(),
      icon: Globe,
      iconBg: "bg-slate-700",
      iconColor: "text-slate-400",
      valueColor: "text-slate-100",
      trend: null,
      comparison: "All regions active"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      {metricsConfig.map((metric, index) => (
        <Card key={index} className="bg-slate-900 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-400 text-sm">{metric.title}</p>
                <p className={`text-2xl font-bold ${metric.valueColor}`}>{metric.value}</p>
              </div>
              <div className={`w-12 h-12 ${metric.iconBg} rounded-lg flex items-center justify-center`}>
                <metric.icon className={`h-5 w-5 ${metric.iconColor}`} />
              </div>
            </div>
            <div className="mt-4 flex items-center space-x-2">
              {metric.trend && (
                <>
                  <metric.trend.icon className={`h-3 w-3 ${metric.trend.color}`} />
                  <span className={`text-sm ${metric.trend.color}`}>{metric.trend.value}</span>
                </>
              )}
              <span className="text-slate-400 text-sm">{metric.comparison}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
