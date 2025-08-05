import { BarChart3, History, AlertTriangle, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useState } from "react";
import { useLocation } from "wouter";

interface SidebarProps {
  selectedSite: string | null;
  onSiteFilter: (site: string | null) => void;
}

export default function Sidebar({ selectedSite, onSiteFilter }: SidebarProps) {
  const [location, setLocation] = useLocation();
  const [showAllSites, setShowAllSites] = useState(true);
  const [showFailedOnly, setShowFailedOnly] = useState(false);
  const [showWarningOnly, setShowWarningOnly] = useState(false);

  const navigationItems = [
    { icon: BarChart3, label: "Dashboard", path: "/", active: location === "/" },
    { icon: History, label: "Journey History", path: "/journey-history", active: location === "/journey-history" },
    { icon: AlertTriangle, label: "Incidents", path: "/incidents", active: location === "/incidents" },
    { icon: Settings, label: "Settings", path: "/settings", active: location === "/settings" },
  ];

  const handleFilterChange = (filterType: string, checked: boolean) => {
    switch (filterType) {
      case 'all':
        setShowAllSites(checked);
        if (checked) {
          setShowFailedOnly(false);
          setShowWarningOnly(false);
          onSiteFilter(null);
        }
        break;
      case 'failed':
        setShowFailedOnly(checked);
        if (checked) {
          setShowAllSites(false);
          setShowWarningOnly(false);
          onSiteFilter('failed');
        }
        break;
      case 'warning':
        setShowWarningOnly(checked);
        if (checked) {
          setShowAllSites(false);
          setShowFailedOnly(false);
          onSiteFilter('warning');
        }
        break;
    }
  };

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-700">
      <div className="p-6">
        <nav className="space-y-2">
          {navigationItems.map((item) => (
            <Button
              key={item.label}
              variant="ghost"
              onClick={() => item.path && setLocation(item.path)}
              className={`w-full justify-start ${
                item.active 
                  ? 'bg-thg-blue text-white hover:bg-thg-blue/90' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <item.icon className="h-4 w-4 mr-3" />
              {item.label}
            </Button>
          ))}
        </nav>
        
        {/* Quick Filters */}
        <div className="mt-8">
          <h3 className="text-sm font-medium text-slate-400 mb-3">Quick Filters</h3>
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="show-all"
                checked={showAllSites}
                onCheckedChange={(checked) => handleFilterChange('all', checked as boolean)}
                className="data-[state=checked]:bg-thg-blue data-[state=checked]:border-thg-blue"
              />
              <label htmlFor="show-all" className="text-sm text-slate-300 cursor-pointer">
                Show All Sites
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="failed-only"
                checked={showFailedOnly}
                onCheckedChange={(checked) => handleFilterChange('failed', checked as boolean)}
                className="data-[state=checked]:bg-red-500 data-[state=checked]:border-red-500"
              />
              <label htmlFor="failed-only" className="text-sm text-slate-300 cursor-pointer">
                Failed Journeys Only
              </label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="warning-only"
                checked={showWarningOnly}
                onCheckedChange={(checked) => handleFilterChange('warning', checked as boolean)}
                className="data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
              />
              <label htmlFor="warning-only" className="text-sm text-slate-300 cursor-pointer">
                Warning Status
              </label>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
