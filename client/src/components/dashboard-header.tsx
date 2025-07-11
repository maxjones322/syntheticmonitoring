import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, RotateCw } from "lucide-react";
import type { DashboardMetrics } from "@shared/schema";

interface DashboardHeaderProps {
  metrics?: DashboardMetrics;
  onExportReport: () => void;
}

export default function DashboardHeader({ metrics, onExportReport }: DashboardHeaderProps) {
  const [refreshInterval, setRefreshInterval] = useState("60s");

  const getOverallStatus = () => {
    if (!metrics) return { text: "Loading...", color: "text-slate-400", dotColor: "bg-slate-400" };
    
    if (metrics.activeIncidents > 0) {
      return { 
        text: `${metrics.activeIncidents} Active Incident${metrics.activeIncidents > 1 ? 's' : ''}`, 
        color: "text-red-400", 
        dotColor: "bg-red-500 animate-pulse" 
      };
    }
    
    if (metrics.successRate < 95) {
      return { 
        text: "Performance Issues", 
        color: "text-amber-400", 
        dotColor: "bg-amber-500 animate-pulse" 
      };
    }
    
    return { 
      text: "All Systems Operational", 
      color: "text-emerald-400", 
      dotColor: "bg-emerald-500 animate-pulse" 
    };
  };

  const status = getOverallStatus();

  return (
    <header className="bg-slate-900 border-b border-slate-700 sticky top-0 z-50">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-thg-blue rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">THG</span>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-white">Synthetic Monitoring Dashboard</h1>
                <p className="text-sm text-slate-400">Global Operations Centre</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Overall Status Indicator */}
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 ${status.dotColor} rounded-full`}></div>
              <span className={`text-sm ${status.color}`}>{status.text}</span>
            </div>
            
            {/* Auto-refresh Controls */}
            <div className="flex items-center space-x-2 bg-slate-800 rounded-lg px-3 py-2">
              <RotateCw className="h-4 w-4 text-slate-400" />
              <Select value={refreshInterval} onValueChange={setRefreshInterval}>
                <SelectTrigger className="w-20 bg-transparent border-none text-sm text-slate-300 focus:ring-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30s">30s</SelectItem>
                  <SelectItem value="60s">60s</SelectItem>
                  <SelectItem value="5m">5m</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Button 
              onClick={onExportReport}
              className="bg-thg-blue hover:bg-blue-600 text-white"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
