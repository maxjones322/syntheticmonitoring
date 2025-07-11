import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ExternalLink } from "lucide-react";
import type { SiteWithLatestRun } from "@shared/schema";

interface SiteCardProps {
  site: SiteWithLatestRun;
  viewMode: 'grid' | 'list';
  onViewScreenshot: (siteName: string, screenshot: string, timestamp: string) => void;
}

export default function SiteCard({ site, viewMode, onViewScreenshot }: SiteCardProps) {
  const getStatusConfig = (status?: string) => {
    switch (status) {
      case 'success':
        return {
          text: 'Healthy',
          color: 'text-emerald-500',
          dotColor: 'bg-emerald-500',
          borderColor: 'border-slate-700',
          progressColor: 'bg-emerald-500'
        };
      case 'failed':
        return {
          text: 'Failed',
          color: 'text-red-500',
          dotColor: 'bg-red-500 animate-pulse',
          borderColor: 'border-red-500/50',
          progressColor: 'bg-red-500'
        };
      case 'warning':
        return {
          text: 'Warning',
          color: 'text-amber-500',
          dotColor: 'bg-amber-500 animate-pulse',
          borderColor: 'border-amber-500/50',
          progressColor: 'bg-amber-500'
        };
      default:
        return {
          text: 'Unknown',
          color: 'text-slate-500',
          dotColor: 'bg-slate-500',
          borderColor: 'border-slate-700',
          progressColor: 'bg-slate-500'
        };
    }
  };

  const statusConfig = getStatusConfig(site.latestRun?.status);
  
  const getProgressValue = () => {
    if (!site.latestRun) return 0;
    if (site.latestRun.status === 'success') return 100;
    if (site.latestRun.status === 'warning') return 90;
    
    // For failed runs, calculate progress based on completed steps
    const totalSteps = 6; // 6 journey stages
    const completedSteps = site.latestRun.steps?.filter(step => 
      step.status === 'success' || step.status === 'warning'
    ).length || 0;
    return (completedSteps / totalSteps) * 100;
  };

  const getJourneyStatus = () => {
    if (!site.latestRun) return 'No data';
    if (site.latestRun.status === 'success') return 'Completed';
    if (site.latestRun.status === 'warning') return 'Slow at Checkout';
    if (site.latestRun.failedStage) {
      const stageName = site.latestRun.failedStage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
      return `Failed at ${stageName}`;
    }
    return 'Failed';
  };

  const getLastRunTime = () => {
    if (!site.latestRun) return 'Never';
    const now = new Date();
    const runTime = new Date(site.latestRun.startedAt);
    const diffMs = now.getTime() - runTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    return `${diffHours}h ago`;
  };

  const getDurationText = () => {
    if (!site.latestRun) return 'N/A';
    if (site.latestRun.status === 'failed') return 'Timeout';
    if (site.latestRun.totalDuration) return `${site.latestRun.totalDuration.toFixed(1)}s`;
    return 'N/A';
  };

  const getScreenshotStatus = () => {
    if (!site.latestRun) return 'No Screenshot';
    if (site.latestRun.status === 'success') return 'Checkout Success';
    if (site.latestRun.status === 'warning') return 'Slow Checkout';
    if (site.latestRun.failedStage) {
      const stageName = site.latestRun.failedStage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase());
      return `${stageName} Failed`;
    }
    return 'Error Screenshot';
  };

  const handleViewScreenshot = () => {
    if (!site.latestRun) return;
    
    const timestamp = `Journey step: ${getJourneyStatus()} - ${getLastRunTime()}`;
    onViewScreenshot(
      site.name,
      site.latestRun.screenshotPath || '',
      timestamp
    );
  };

  const stageLabels = ['Homepage', 'Product', 'Basket', 'Checkout'];
  const getStageStatuses = () => {
    if (!site.latestRun?.steps) return stageLabels.map(() => 'text-slate-500');
    
    return stageLabels.map((_, index) => {
      const step = site.latestRun!.steps[index];
      if (!step) return 'text-slate-500';
      
      switch (step.status) {
        case 'success': return 'text-emerald-500';
        case 'failed': return 'text-red-500';
        case 'warning': return 'text-amber-500';
        default: return 'text-slate-500';
      }
    });
  };

  const stageStatuses = getStageStatuses();

  if (viewMode === 'list') {
    return (
      <Card className={`bg-slate-900 ${statusConfig.borderColor} border hover:border-slate-600 transition-colors`}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div 
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: site.color }}
              >
                <span className="text-white font-bold text-xs">{site.abbreviation}</span>
              </div>
              <div>
                <h3 className="font-semibold text-white">{site.name}</h3>
                <p className="text-xs text-slate-400">{site.category}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-slate-400">Status</p>
                <div className="flex items-center space-x-1">
                  <div className={`w-2 h-2 ${statusConfig.dotColor} rounded-full`}></div>
                  <span className={`text-sm ${statusConfig.color}`}>{statusConfig.text}</span>
                </div>
              </div>
              
              <div className="text-right">
                <p className="text-sm text-slate-400">Last Run</p>
                <p className="text-sm text-white font-medium">{getLastRunTime()}</p>
              </div>
              
              <div className="text-right">
                <p className="text-sm text-slate-400">Duration</p>
                <p className={`text-sm font-medium ${
                  site.latestRun?.status === 'failed' ? 'text-red-500' :
                  site.latestRun?.status === 'warning' ? 'text-amber-500' : 'text-white'
                }`}>
                  {getDurationText()}
                </p>
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={handleViewScreenshot}
                className="text-thg-blue hover:text-blue-400"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-slate-900 ${statusConfig.borderColor} border overflow-hidden hover:border-slate-600 transition-colors cursor-pointer`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div 
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: site.color }}
            >
              <span className="text-white font-bold text-xs">{site.abbreviation}</span>
            </div>
            <div>
              <h3 className="font-semibold text-white">{site.name}</h3>
              <p className="text-xs text-slate-400">{site.category}</p>
            </div>
          </div>
          <div className="flex items-center space-x-1">
            <div className={`w-2 h-2 ${statusConfig.dotColor} rounded-full`}></div>
            <span className={`text-xs ${statusConfig.color}`}>{statusConfig.text}</span>
          </div>
        </div>
        
        {/* Journey Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">Journey Progress</span>
            <span className={`text-sm ${statusConfig.color}`}>{getJourneyStatus()}</span>
          </div>
          <Progress 
            value={getProgressValue()} 
            className="w-full h-2 bg-slate-800"
            indicatorClassName={statusConfig.progressColor}
          />
          <div className="flex justify-between text-xs mt-1">
            {stageLabels.map((label, index) => (
              <span key={label} className={stageStatuses[index]}>{label}</span>
            ))}
          </div>
        </div>
        
        {/* Metrics */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-400">Last Run</p>
            <p className="text-white font-medium">{getLastRunTime()}</p>
          </div>
          <div>
            <p className="text-slate-400">Duration</p>
            <p className={`font-medium ${
              site.latestRun?.status === 'failed' ? 'text-red-500' :
              site.latestRun?.status === 'warning' ? 'text-amber-500' : 'text-white'
            }`}>
              {getDurationText()}
            </p>
          </div>
        </div>
      </CardContent>
      
      {/* Screenshot Preview */}
      <div className={`p-4 border-t ${
        site.latestRun?.status === 'failed' ? 'bg-red-900/20 border-red-500/50' :
        site.latestRun?.status === 'warning' ? 'bg-amber-900/20 border-amber-500/50' :
        'bg-slate-800 border-slate-700'
      }`}>
        <div className="flex items-center justify-between">
          <span className={`text-xs ${
            site.latestRun?.status === 'failed' ? 'text-red-400' :
            site.latestRun?.status === 'warning' ? 'text-amber-400' :
            'text-slate-400'
          }`}>
            {site.latestRun?.status === 'failed' ? 'Error Screenshot' :
             site.latestRun?.status === 'warning' ? 'Performance Warning' :
             'Latest Screenshot'}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleViewScreenshot}
            className={`text-xs ${
              site.latestRun?.status === 'failed' ? 'text-red-400 hover:text-red-300' :
              site.latestRun?.status === 'warning' ? 'text-amber-400 hover:text-amber-300' :
              'text-thg-blue hover:text-blue-400'
            }`}
          >
            View Full
          </Button>
        </div>
        <div className={`mt-2 h-20 rounded-lg flex items-center justify-center ${
          site.latestRun?.status === 'failed' ? 'bg-red-900/40' :
          site.latestRun?.status === 'warning' ? 'bg-amber-900/40' :
          'bg-slate-700'
        }`}>
          <span className={`text-xs ${
            site.latestRun?.status === 'failed' ? 'text-red-400' :
            site.latestRun?.status === 'warning' ? 'text-amber-400' :
            'text-slate-500'
          }`}>
            {getScreenshotStatus()}
          </span>
        </div>
      </div>
    </Card>
  );
}
