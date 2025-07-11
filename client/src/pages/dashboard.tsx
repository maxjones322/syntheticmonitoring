import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import DashboardHeader from "@/components/dashboard-header";
import Sidebar from "@/components/sidebar";
import MetricsCards from "@/components/metrics-cards";
import SiteCard from "@/components/site-card";
import JourneyTimeline from "@/components/journey-timeline";
import PerformanceBreakdown from "@/components/performance-breakdown";
import ScreenshotModal from "@/components/screenshot-modal";
import { RotateCw, Grid3X3, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SiteWithLatestRun } from "@shared/schema";

export default function Dashboard() {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedSite, setSelectedSite] = useState<string | null>(null);
  const [screenshotModal, setScreenshotModal] = useState<{
    isOpen: boolean;
    siteName: string;
    screenshot: string;
    timestamp: string;
  }>({
    isOpen: false,
    siteName: '',
    screenshot: '',
    timestamp: ''
  });

  const { data: sites, isLoading: sitesLoading, refetch: refetchSites } = useQuery({
    queryKey: ['/api/sites'],
    refetchInterval: 60000, // Auto-refresh every minute
  });

  const { data: metrics, isLoading: metricsLoading } = useQuery({
    queryKey: ['/api/metrics'],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
  });

  const handleRefreshAll = () => {
    refetchSites();
  };

  const handleViewScreenshot = (siteName: string, screenshot: string, timestamp: string) => {
    setScreenshotModal({
      isOpen: true,
      siteName,
      screenshot,
      timestamp
    });
  };

  const closeScreenshotModal = () => {
    setScreenshotModal(prev => ({ ...prev, isOpen: false }));
  };

  const filteredSites = sites?.filter((site: SiteWithLatestRun) => 
    selectedSite === null || selectedSite === 'all' || site.slug === selectedSite
  ) || [];

  return (
    <div className="min-h-screen bg-thg-darker text-slate-100">
      <DashboardHeader 
        metrics={metrics}
        onExportReport={() => window.open('/api/export/report', '_blank')}
      />
      
      <div className="flex min-h-screen bg-thg-darker">
        <Sidebar 
          selectedSite={selectedSite}
          onSiteFilter={setSelectedSite}
        />

        <main className="flex-1 p-6">
          {/* Key Metrics */}
          <MetricsCards metrics={metrics} isLoading={metricsLoading} />

          {/* Site Status Cards */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-white">Site Status Overview</h2>
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleRefreshAll}
                  className="text-slate-400 hover:text-white hover:bg-slate-800"
                  title="Refresh All"
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('grid')}
                  className={`text-slate-400 hover:text-white hover:bg-slate-800 ${viewMode === 'grid' ? 'bg-slate-800 text-white' : ''}`}
                  title="Grid View"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewMode('list')}
                  className={`text-slate-400 hover:text-white hover:bg-slate-800 ${viewMode === 'list' ? 'bg-slate-800 text-white' : ''}`}
                  title="List View"
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {sitesLoading ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="bg-slate-900 rounded-xl border border-slate-700 overflow-hidden animate-pulse">
                    <div className="p-6">
                      <div className="h-6 bg-slate-700 rounded mb-4"></div>
                      <div className="h-4 bg-slate-700 rounded mb-2"></div>
                      <div className="h-16 bg-slate-700 rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`grid gap-6 ${
                viewMode === 'grid' 
                  ? 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-4' 
                  : 'grid-cols-1'
              }`}>
                {filteredSites.map((site: SiteWithLatestRun) => (
                  <SiteCard
                    key={site.id}
                    site={site}
                    viewMode={viewMode}
                    onViewScreenshot={handleViewScreenshot}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Journey Timeline & Performance Breakdown */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <JourneyTimeline selectedSite={selectedSite} />
            <PerformanceBreakdown />
          </div>
        </main>
      </div>

      <ScreenshotModal
        isOpen={screenshotModal.isOpen}
        siteName={screenshotModal.siteName}
        screenshot={screenshotModal.screenshot}
        timestamp={screenshotModal.timestamp}
        onClose={closeScreenshotModal}
      />
    </div>
  );
}
