// This file contains mock data for development purposes
// In production, all data would come from the OpenStack API

export const mockScreenshots = {
  'lookfantastic': {
    'checkout-success': 'Living Proof product checkout confirmation page showing order summary and success message',
    'product-page': 'Living Proof Style Lab Flex Hair Spray product page with product details and add to basket button',
    'add-to-basket': 'Product successfully added to basket confirmation',
    'view-basket': 'Shopping basket showing Living Proof hair spray with quantity and price',
    'guest-checkout': 'Guest checkout form with email input and marketing consent options',
    'homepage-load': 'Lookfantastic homepage with beauty products and promotional banners'
  },
  'myprotein': {
    'checkout-success': 'Myprotein order confirmation page showing protein supplement purchase',
    'product-page': 'Impact Whey Protein product page with nutrition information',
    'add-to-basket': 'Protein supplement added to basket confirmation',
    'view-basket': 'Shopping basket with protein supplements and delivery options',
    'guest-checkout': 'Guest checkout with shipping address form',
    'homepage-load': 'Myprotein homepage with sports nutrition products'
  },
  'coggles': {
    'add-to-basket-error': 'Error page showing timeout when trying to add designer item to basket',
    'product-page': 'Designer fashion item product page with size selection',
    'homepage-load': 'Coggles homepage with luxury fashion items'
  },
  'dermstore': {
    'checkout-slow': 'Dermstore checkout page loading slowly with skincare products',
    'product-page': 'Premium skincare product page with ingredient details',
    'view-basket': 'Shopping basket with skincare routine products',
    'guest-checkout': 'Slow-loading checkout form for skincare products',
    'homepage-load': 'Dermstore homepage with skincare and beauty products'
  }
};

export function getScreenshotDescription(siteName: string, screenshotPath: string): string {
  const siteKey = siteName.toLowerCase().replace(/\s+/g, '');
  const pathParts = screenshotPath.split('/');
  const filename = pathParts[pathParts.length - 1]?.replace('.png', '') || '';
  
  const siteScreenshots = mockScreenshots[siteKey as keyof typeof mockScreenshots];
  if (siteScreenshots && filename in siteScreenshots) {
    return siteScreenshots[filename as keyof typeof siteScreenshots];
  }
  
  return `Screenshot from ${siteName} journey monitoring`;
}
