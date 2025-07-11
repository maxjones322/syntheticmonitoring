import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function PerformanceBreakdown() {
  const stagePerformance = [
    { name: "Homepage Load", slug: "homepage-load", avgTime: "2.1s", performance: 85, color: "bg-emerald-500" },
    { name: "Product Page", slug: "product-page", avgTime: "1.8s", performance: 92, color: "bg-emerald-500" },
    { name: "Add to Basket", slug: "add-to-basket", avgTime: "3.2s", performance: 70, color: "bg-amber-500" },
    { name: "View Basket", slug: "view-basket", avgTime: "1.5s", performance: 95, color: "bg-emerald-500" },
    { name: "Guest Checkout", slug: "guest-checkout", avgTime: "2.8s", performance: 88, color: "bg-emerald-500" },
    { name: "Checkout Complete", slug: "checkout-complete", avgTime: "4.1s", performance: 65, color: "bg-amber-500" },
  ];

  const successRates = [
    { name: "Homepage Load", rate: "100%" },
    { name: "Product Page", rate: "98.5%" },
    { name: "Add to Basket", rate: "87.5%" },
    { name: "View Basket", rate: "95.2%" },
    { name: "Guest Checkout", rate: "92.1%" },
    { name: "Checkout Complete", rate: "94.2%" },
  ];

  const getSuccessRateColor = (rate: string) => {
    const numRate = parseFloat(rate);
    if (numRate >= 95) return "text-emerald-500";
    if (numRate >= 90) return "text-amber-500";
    return "text-red-500";
  };

  return (
    <Card className="bg-slate-900 border-slate-700">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-white">Performance Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {stagePerformance.map((stage, index) => (
            <div key={stage.name}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-400 text-sm">{stage.name}</span>
                <span className="text-white text-sm font-medium">{stage.avgTime} avg</span>
              </div>
              <Progress 
                value={stage.performance} 
                className="w-full h-2 bg-slate-800"
                indicatorClassName={stage.color}
              />
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-700">
          <h4 className="text-white font-medium mb-3">Success Rate by Stage</h4>
          <div className="space-y-2 text-sm">
            {successRates.map((item, index) => (
              <div key={item.name} className="flex justify-between">
                <span className="text-slate-400">{item.name}</span>
                <span className={getSuccessRateColor(item.rate)}>{item.rate}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
