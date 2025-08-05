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
          {/* Placeholder for screenshot */}
          <div className="bg-slate-800 rounded-xl h-96 flex items-center justify-center border-2 border-dashed border-slate-600">
            <div className="text-center p-8">
              <Image className="h-20 w-20 text-slate-500 mx-auto mb-4" />
              <div className="space-y-2">
                <p className="text-slate-300 text-xl font-medium">Screenshot Placeholder</p>
                <p className="text-slate-400 text-lg">{siteName}</p>
                <div className="mt-4 p-3 bg-slate-700 rounded-lg">
                  <p className="text-slate-300 text-sm font-medium mb-1">Journey Stage Screenshot:</p>
                  <p className="text-slate-400 text-sm">
                    {screenshot?.includes('checkout-success') ? 'Successful checkout completion page' :
                     screenshot?.includes('error') ? 'Error page at failed journey stage' :
                     screenshot?.includes('product-page') ? 'Product page with add to basket button' :
                     screenshot?.includes('view-basket') ? 'Shopping basket with items' :
                     screenshot?.includes('guest-checkout') ? 'Guest checkout form page' :
                     screenshot?.includes('homepage') ? 'Website homepage loading' :
                     'Journey monitoring screenshot'}
                  </p>
                </div>
                <p className="text-slate-500 text-xs mt-4">
                  Real screenshots from Playwright automation would appear here
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
