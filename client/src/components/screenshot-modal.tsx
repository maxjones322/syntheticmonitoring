import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Image } from "lucide-react";

interface ScreenshotModalProps {
  isOpen: boolean;
  siteName: string;
  screenshot: string;
  timestamp: string;
  onClose: () => void;
}

export default function ScreenshotModal({ 
  isOpen, 
  siteName, 
  screenshot, 
  timestamp, 
  onClose 
}: ScreenshotModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full max-h-[90vh] bg-slate-900 border-slate-700 text-white">
        <DialogHeader className="border-b border-slate-700 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold text-white">
                {siteName} Screenshot
              </DialogTitle>
              <p className="text-slate-400 mt-1">{timestamp}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        
        <div className="py-6">
          {/* Placeholder for screenshot - in production this would display the actual screenshot */}
          <div className="bg-slate-800 rounded-xl h-96 flex items-center justify-center">
            <div className="text-center">
              <Image className="h-16 w-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg mb-2">Screenshot: {siteName}</p>
              <p className="text-slate-500 text-sm">
                {screenshot ? `Path: ${screenshot}` : 'Screenshot would be displayed here from OpenStack API'}
              </p>
              <p className="text-slate-600 text-xs mt-2">
                In production, this would show the actual screenshot from the journey monitoring system
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
