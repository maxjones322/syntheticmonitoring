import { 
  sites, 
  journeyRuns, 
  journeySteps, 
  journeyStages,
  dashboardMetrics,
  type Site, 
  type JourneyRun, 
  type JourneyStep,
  type JourneyStage,
  type DashboardMetrics,
  type InsertSite, 
  type InsertJourneyRun, 
  type InsertJourneyStep,
  type InsertDashboardMetrics,
  type SiteWithLatestRun,
  type JourneyEvent
} from "@shared/schema";

export interface IStorage {
  // Sites
  getSites(): Promise<Site[]>;
  getSitesWithLatestRuns(): Promise<SiteWithLatestRun[]>;
  getSiteById(id: number): Promise<Site | undefined>;
  createSite(site: InsertSite): Promise<Site>;

  // Journey Stages
  getJourneyStages(): Promise<JourneyStage[]>;

  // Journey Runs
  getJourneyRuns(siteId?: number, limit?: number): Promise<JourneyRun[]>;
  getJourneyRunById(id: number): Promise<JourneyRun | undefined>;
  createJourneyRun(run: InsertJourneyRun): Promise<JourneyRun>;

  // Journey Steps
  getJourneyStepsByRunId(runId: number): Promise<JourneyStep[]>;
  createJourneyStep(step: InsertJourneyStep): Promise<JourneyStep>;

  // Dashboard Metrics
  getDashboardMetrics(): Promise<DashboardMetrics | undefined>;
  updateDashboardMetrics(metrics: InsertDashboardMetrics): Promise<DashboardMetrics>;

  // Journey Events (for timeline)
  getJourneyEvents(limit?: number): Promise<JourneyEvent[]>;
}

export class MemStorage implements IStorage {
  private sites: Map<number, Site>;
  private journeyRuns: Map<number, JourneyRun>;
  private journeySteps: Map<number, JourneyStep>;
  private journeyStages: Map<number, JourneyStage>;
  private dashboardMetrics: DashboardMetrics | undefined;
  private currentSiteId: number;
  private currentRunId: number;
  private currentStepId: number;
  private currentStageId: number;

  constructor() {
    this.sites = new Map();
    this.journeyRuns = new Map();
    this.journeySteps = new Map();
    this.journeyStages = new Map();
    this.currentSiteId = 1;
    this.currentRunId = 1;
    this.currentStepId = 1;
    this.currentStageId = 1;

    this.initializeData();
  }

  private initializeData() {
    // Initialize journey stages
    const stages = [
      { name: "Homepage Load", slug: "homepage-load", order: 1 },
      { name: "Product Page", slug: "product-page", order: 2 },
      { name: "Add to Basket", slug: "add-to-basket", order: 3 },
      { name: "View Basket", slug: "view-basket", order: 4 },
      { name: "Guest Checkout", slug: "guest-checkout", order: 5 },
      { name: "Checkout Complete", slug: "checkout-complete", order: 6 }
    ];

    stages.forEach(stage => {
      const stageRecord: JourneyStage = { id: this.currentStageId++, ...stage };
      this.journeyStages.set(stageRecord.id, stageRecord);
    });

    // Initialize sites
    const siteData = [
      { name: "Lookfantastic", slug: "lookfantastic", category: "Beauty & Cosmetics", url: "https://www.lookfantastic.com", color: "#EC4899", abbreviation: "LF" },
      { name: "Myprotein", slug: "myprotein", category: "Sports Nutrition", url: "https://www.myprotein.com", color: "#2563EB", abbreviation: "MP" },
      { name: "Coggles", slug: "coggles", category: "Fashion & Lifestyle", url: "https://www.coggles.com", color: "#F97316", abbreviation: "CG" },
      { name: "Myvitamins", slug: "myvitamins", category: "Health & Wellness", url: "https://www.myvitamins.com", color: "#10B981", abbreviation: "MV" },
      { name: "Speedo", slug: "speedo", category: "Swimwear", url: "https://www.speedo.com", color: "#DC2626", abbreviation: "SP" },
      { name: "All Beauty", slug: "allbeauty", category: "Beauty Products", url: "https://www.allbeauty.com", color: "#8B5CF6", abbreviation: "AB" },
      { name: "Cult Beauty", slug: "cultbeauty", category: "Premium Beauty", url: "https://www.cultbeauty.co.uk", color: "#6366F1", abbreviation: "CB" },
      { name: "Dermstore", slug: "dermstore", category: "Skincare", url: "https://www.dermstore.com", color: "#14B8A6", abbreviation: "DS" }
    ];

    siteData.forEach(site => {
      const siteRecord: Site = { id: this.currentSiteId++, ...site, isActive: true };
      this.sites.set(siteRecord.id, siteRecord);
    });

    // Initialize sample journey runs with realistic data
    this.initializeSampleJourneyRuns();

    // Initialize dashboard metrics
    this.dashboardMetrics = {
      id: 1,
      successRate: 94.2,
      avgJourneyTime: 12.4,
      activeIncidents: 2,
      totalSites: 8,
      lastUpdated: new Date()
    };
  }

  private initializeSampleJourneyRuns() {
    const now = new Date();
    const siteArray = Array.from(this.sites.values());
    
    siteArray.forEach((site, index) => {
      // Create recent run for each site
      const runTime = new Date(now.getTime() - (index + 1) * 60000); // 1-8 minutes ago
      
      let status: 'success' | 'failed' | 'warning' = 'success';
      let totalDuration = 10 + Math.random() * 5; // 10-15 seconds
      let failedStage: string | undefined;
      let errorMessage: string | undefined;
      
      // Make Coggles fail at "Add to Basket" stage
      if (site.slug === 'coggles') {
        status = 'failed';
        failedStage = 'add-to-basket';
        errorMessage = 'Timeout error at Add to Basket stage';
        totalDuration = 0;
      }
      
      // Make Dermstore slow/warning
      if (site.slug === 'dermstore') {
        status = 'warning';
        totalDuration = 28.4;
      }

      const run: JourneyRun = {
        id: this.currentRunId++,
        siteId: site.id,
        status,
        totalDuration,
        startedAt: runTime,
        completedAt: status === 'failed' ? null : new Date(runTime.getTime() + (totalDuration || 15) * 1000),
        failedStage: failedStage || null,
        errorMessage: errorMessage || null,
        screenshotPath: status === 'success' ? `/screenshots/${site.slug}/checkout-success.png` : 
                       status === 'failed' ? `/screenshots/${site.slug}/${failedStage}-error.png` :
                       `/screenshots/${site.slug}/checkout-slow.png`
      };

      this.journeyRuns.set(run.id, run);

      // Create journey steps
      const stages = Array.from(this.journeyStages.values()).sort((a, b) => a.order - b.order);
      stages.forEach((stage, stageIndex) => {
        let stepStatus: 'success' | 'failed' | 'warning' | 'skipped' = 'success';
        let stepDuration = 1 + Math.random() * 3; // 1-4 seconds per step
        let stepError: string | undefined;

        if (status === 'failed' && stage.slug === failedStage) {
          stepStatus = 'failed';
          stepError = errorMessage;
        } else if (status === 'failed' && stage.order > stages.find(s => s.slug === failedStage)!.order) {
          stepStatus = 'skipped';
          stepDuration = 0;
        } else if (status === 'warning' && stage.slug === 'checkout-complete') {
          stepStatus = 'warning';
          stepDuration = 18.2; // Slow checkout
        }

        const stepStartTime = new Date(runTime.getTime() + stageIndex * 2000);
        const step: JourneyStep = {
          id: this.currentStepId++,
          runId: run.id,
          stageSlug: stage.slug,
          stageName: stage.name,
          status: stepStatus,
          duration: stepStatus === 'skipped' ? null : stepDuration,
          startedAt: stepStartTime,
          completedAt: stepStatus === 'skipped' ? null : new Date(stepStartTime.getTime() + (stepDuration || 0) * 1000),
          screenshotPath: stepStatus !== 'skipped' ? `/screenshots/${site.slug}/${stage.slug}.png` : null,
          errorMessage: stepError || null
        };

        this.journeySteps.set(step.id, step);
      });
    });
  }

  async getSites(): Promise<Site[]> {
    return Array.from(this.sites.values());
  }

  async getSitesWithLatestRuns(): Promise<SiteWithLatestRun[]> {
    const sites = Array.from(this.sites.values());
    const result: SiteWithLatestRun[] = [];

    for (const site of sites) {
      const runs = Array.from(this.journeyRuns.values())
        .filter(run => run.siteId === site.id)
        .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
      
      const latestRun = runs[0];
      let runWithSteps;
      
      if (latestRun) {
        const steps = Array.from(this.journeySteps.values())
          .filter(step => step.runId === latestRun.id);
        runWithSteps = { ...latestRun, steps };
      }

      result.push({
        ...site,
        latestRun: runWithSteps
      });
    }

    return result;
  }

  async getSiteById(id: number): Promise<Site | undefined> {
    return this.sites.get(id);
  }

  async createSite(insertSite: InsertSite): Promise<Site> {
    const id = this.currentSiteId++;
    const site: Site = { ...insertSite, id, isActive: insertSite.isActive ?? true };
    this.sites.set(id, site);
    return site;
  }

  async getJourneyStages(): Promise<JourneyStage[]> {
    return Array.from(this.journeyStages.values()).sort((a, b) => a.order - b.order);
  }

  async getJourneyRuns(siteId?: number, limit = 50): Promise<JourneyRun[]> {
    const runs = Array.from(this.journeyRuns.values())
      .filter(run => siteId ? run.siteId === siteId : true)
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);
    return runs;
  }

  async getJourneyRunById(id: number): Promise<JourneyRun | undefined> {
    return this.journeyRuns.get(id);
  }

  async createJourneyRun(insertRun: InsertJourneyRun): Promise<JourneyRun> {
    const id = this.currentRunId++;
    const run: JourneyRun = { 
      ...insertRun, 
      id,
      totalDuration: insertRun.totalDuration ?? null,
      completedAt: insertRun.completedAt ?? null,
      failedStage: insertRun.failedStage ?? null,
      errorMessage: insertRun.errorMessage ?? null,
      screenshotPath: insertRun.screenshotPath ?? null
    };
    this.journeyRuns.set(id, run);
    return run;
  }

  async getJourneyStepsByRunId(runId: number): Promise<JourneyStep[]> {
    return Array.from(this.journeySteps.values())
      .filter(step => step.runId === runId);
  }

  async createJourneyStep(insertStep: InsertJourneyStep): Promise<JourneyStep> {
    const id = this.currentStepId++;
    const step: JourneyStep = { 
      ...insertStep, 
      id,
      duration: insertStep.duration ?? null,
      completedAt: insertStep.completedAt ?? null,
      screenshotPath: insertStep.screenshotPath ?? null,
      errorMessage: insertStep.errorMessage ?? null
    };
    this.journeySteps.set(id, step);
    return step;
  }

  async getDashboardMetrics(): Promise<DashboardMetrics | undefined> {
    return this.dashboardMetrics;
  }

  async updateDashboardMetrics(insertMetrics: InsertDashboardMetrics): Promise<DashboardMetrics> {
    this.dashboardMetrics = { id: 1, ...insertMetrics };
    return this.dashboardMetrics;
  }

  async getJourneyEvents(limit = 20): Promise<JourneyEvent[]> {
    const runs = Array.from(this.journeyRuns.values())
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);

    const events: JourneyEvent[] = [];

    for (const run of runs) {
      const site = this.sites.get(run.siteId);
      if (!site) continue;

      const steps = Array.from(this.journeySteps.values())
        .filter(step => step.runId === run.id);

      let title: string;
      let description: string;

      if (run.status === 'success') {
        title = `${site.name} - Checkout Complete`;
        description = `Journey completed successfully in ${run.totalDuration?.toFixed(1)}s`;
      } else if (run.status === 'failed') {
        title = `${site.name} - ${run.failedStage?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} Failed`;
        description = run.errorMessage || 'Journey failed';
      } else {
        title = `${site.name} - Slow Performance`;
        description = `Checkout stage took ${run.totalDuration?.toFixed(1)}s (threshold: 15s)`;
      }

      events.push({
        id: run.id.toString(),
        siteName: site.name,
        siteSlug: site.slug,
        status: run.status as 'success' | 'failed' | 'warning',
        title,
        description,
        timestamp: run.startedAt,
        stages: steps.map(step => ({
          name: step.stageName,
          status: step.status as 'success' | 'failed' | 'warning' | 'skipped'
        }))
      });
    }

    return events;
  }
}

export const storage = new MemStorage();
