import { Check, X, AlertTriangle, Clock } from "lucide-react";
import type { JourneyStep } from "@shared/schema";

interface JourneyProgressProps {
  steps?: JourneyStep[];
  status?: string;
  size?: 'sm' | 'md' | 'lg';
}

const journeyStages = [
  { name: "Homepage", slug: "homepage-load" },
  { name: "Product", slug: "product-page" },
  { name: "Add to Basket", slug: "add-to-basket" },
  { name: "View Basket", slug: "view-basket" },
  { name: "Checkout", slug: "guest-checkout" },
  { name: "Complete", slug: "checkout-complete" }
];

export default function JourneyProgress({ steps = [], status, size = 'md' }: JourneyProgressProps) {
  const getStepStatus = (stageSlug: string) => {
    const step = steps.find(s => s.stageSlug === stageSlug);
    if (!step) return 'pending';
    return step.status;
  };

  const getStatusIcon = (stepStatus: string) => {
    switch (stepStatus) {
      case 'success':
        return <Check className="w-full h-full text-white" />;
      case 'failed':
        return <X className="w-full h-full text-white" />;
      case 'warning':
        return <AlertTriangle className="w-full h-full text-white" />;
      case 'skipped':
        return <X className="w-full h-full text-slate-500" />;
      default:
        return <Clock className="w-full h-full text-slate-400" />;
    }
  };

  const getStatusColor = (stepStatus: string, isActive: boolean = false) => {
    if (isActive && stepStatus === 'pending') {
      return 'bg-blue-500 animate-pulse';
    }
    
    switch (stepStatus) {
      case 'success':
        return 'bg-emerald-500';
      case 'failed':
        return 'bg-red-500';
      case 'warning':
        return 'bg-amber-500';
      case 'skipped':
        return 'bg-slate-600';
      default:
        return 'bg-slate-700';
    }
  };

  const getLineColor = (prevStatus: string, currentStatus: string) => {
    if (prevStatus === 'success' && (currentStatus === 'success' || currentStatus === 'warning')) {
      return 'bg-emerald-500';
    }
    if (prevStatus === 'success' && currentStatus === 'failed') {
      return 'bg-red-500';
    }
    if (prevStatus === 'success') {
      return 'bg-emerald-500';
    }
    return 'bg-slate-700';
  };

  const getCurrentStageIndex = () => {
    if (status === 'success') return journeyStages.length;
    if (status === 'failed') {
      const failedIndex = journeyStages.findIndex(stage => 
        steps.some(step => step.stageSlug === stage.slug && step.status === 'failed')
      );
      return failedIndex >= 0 ? failedIndex : 0;
    }
    return journeyStages.findIndex(stage => getStepStatus(stage.slug) === 'pending');
  };

  const currentStageIndex = getCurrentStageIndex();

  const sizeConfig = {
    sm: { circle: 'w-6 h-6', icon: 'w-3 h-3', line: 'h-0.5', text: 'text-xs' },
    md: { circle: 'w-8 h-8', icon: 'w-4 h-4', line: 'h-1', text: 'text-sm' },
    lg: { circle: 'w-10 h-10', icon: 'w-5 h-5', line: 'h-1', text: 'text-base' }
  };

  const config = sizeConfig[size];

  return (
    <div className="w-full">
      {/* Progress Circles */}
      <div className="flex items-center justify-between mb-2">
        {journeyStages.map((stage, index) => {
          const stepStatus = getStepStatus(stage.slug);
          const isActive = index === currentStageIndex;
          const isConnected = index < journeyStages.length - 1;
          
          return (
            <div key={stage.slug} className="flex items-center flex-1">
              {/* Circle */}
              <div 
                className={`
                  ${config.circle} 
                  ${getStatusColor(stepStatus, isActive)} 
                  rounded-full 
                  flex 
                  items-center 
                  justify-center 
                  flex-shrink-0
                  transition-all 
                  duration-300
                  ${isActive ? 'ring-2 ring-blue-400 ring-offset-2 ring-offset-slate-900' : ''}
                `}
              >
                <div className={config.icon}>
                  {getStatusIcon(stepStatus)}
                </div>
              </div>
              
              {/* Connecting Line */}
              {isConnected && (
                <div className="flex-1 mx-2">
                  <div 
                    className={`
                      ${config.line} 
                      ${getLineColor(stepStatus, getStepStatus(journeyStages[index + 1].slug))} 
                      transition-all 
                      duration-500
                    `}
                  ></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Stage Labels */}
      <div className="flex items-center justify-between">
        {journeyStages.map((stage, index) => {
          const stepStatus = getStepStatus(stage.slug);
          const isActive = index === currentStageIndex;
          
          return (
            <div key={`${stage.slug}-label`} className="flex-1">
              <div className="text-center">
                <span 
                  className={`
                    ${config.text} 
                    transition-colors 
                    duration-300
                    ${isActive ? 'text-blue-400 font-medium' : 
                      stepStatus === 'success' ? 'text-emerald-500' :
                      stepStatus === 'failed' ? 'text-red-500' :
                      stepStatus === 'warning' ? 'text-amber-500' :
                      'text-slate-500'}
                  `}
                >
                  {stage.name}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}