import { ReactNode } from "react";
import DashboardHeader from "@/components/dashboard-header";
import Sidebar from "@/components/sidebar";
import { useQuery } from "@tanstack/react-query";
import type { DashboardMetrics } from "@shared/schema";

interface LayoutProps {
  children: ReactNode;
  selectedSite?: string | null;
  onSiteFilter?: (site: string | null) => void;
  showSiteFilter?: boolean;
}

export default function Layout({ 
  children, 
  selectedSite = null, 
  onSiteFilter = () => {}, 
  showSiteFilter = false 
}: LayoutProps) {
  const { data: metrics } = useQuery<DashboardMetrics>({
    queryKey: ['/api/metrics'],
    refetchInterval: 30000,
  });

  return (
    <div className="min-h-screen bg-thg-darker text-slate-100">
      <DashboardHeader 
        metrics={metrics}
        onExportReport={() => window.open('/api/export/report', '_blank')}
      />
      
      <div className="flex min-h-screen bg-thg-darker">
        <Sidebar 
          selectedSite={selectedSite}
          onSiteFilter={onSiteFilter}
        />

        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}