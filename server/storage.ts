import { 
  sites, 
  journeyRuns, 
  journeySteps, 
  journeyStages,
  dashboardMetrics,
  incidents,
  teams,
  teamMemberships,
  alertRules,
  type Site, 
  type JourneyRun, 
  type JourneyStep,
  type JourneyStage,
  type DashboardMetrics,
  type Incident,
  type Team,
  type TeamMembership,
  type AlertRule,
  type InsertSite, 
  type InsertJourneyRun, 
  type InsertJourneyStep,
  type InsertDashboardMetrics,
  type InsertIncident,
  type InsertTeam,
  type InsertTeamMembership,
  type InsertAlertRule,
  type SiteWithLatestRun,
  type JourneyEvent
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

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

  // Incidents
  getIncidents(limit?: number): Promise<Incident[]>;
  getIncidentById(id: number): Promise<Incident | undefined>;
  createIncident(incident: InsertIncident): Promise<Incident>;
  updateIncident(id: number, updates: Partial<InsertIncident>): Promise<Incident>;
  getActiveIncidents(): Promise<Incident[]>;
  checkForNewIncidents(): Promise<void>;

  // Teams
  getTeams(): Promise<Team[]>;
  getTeamById(id: number): Promise<Team | undefined>;
  createTeam(team: InsertTeam): Promise<Team>;
  updateTeam(id: number, updates: Partial<InsertTeam>): Promise<Team>;
  deleteTeam(id: number): Promise<void>;

  // Team Memberships
  getTeamMemberships(teamId: number): Promise<TeamMembership[]>;
  createTeamMembership(membership: InsertTeamMembership): Promise<TeamMembership>;
  deleteTeamMembership(id: number): Promise<void>;

  // Alert Rules
  getAlertRules(teamId?: number): Promise<AlertRule[]>;
  createAlertRule(rule: InsertAlertRule): Promise<AlertRule>;
  updateAlertRule(id: number, updates: Partial<InsertAlertRule>): Promise<AlertRule>;
  deleteAlertRule(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private sites: Map<number, Site>;
  private journeyRuns: Map<number, JourneyRun>;
  private journeySteps: Map<number, JourneyStep>;
  private journeyStages: Map<number, JourneyStage>;
  private dashboardMetrics: DashboardMetrics | undefined;
  private teams: Map<number, Team>;
  private teamMemberships: Map<number, TeamMembership>;
  private alertRules: Map<number, AlertRule>;
  private incidents: Map<number, Incident>;
  private currentSiteId: number;
  private currentRunId: number;
  private currentStepId: number;
  private currentStageId: number;
  private currentTeamId: number;
  private currentMembershipId: number;
  private currentRuleId: number;
  private currentIncidentId: number;

  constructor() {
    this.sites = new Map();
    this.journeyRuns = new Map();
    this.journeySteps = new Map();
    this.journeyStages = new Map();
    this.teams = new Map();
    this.teamMemberships = new Map();
    this.alertRules = new Map();
    this.incidents = new Map();
    this.currentSiteId = 1;
    this.currentRunId = 1;
    this.currentStepId = 1;
    this.currentStageId = 1;
    this.currentTeamId = 1;
    this.currentMembershipId = 1;
    this.currentRuleId = 1;
    this.currentIncidentId = 1;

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

  // Team management methods for MemStorage
  async getTeams(): Promise<Team[]> {
    return Array.from(this.teams.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getTeamById(id: number): Promise<Team | undefined> {
    return this.teams.get(id);
  }

  async createTeam(insertTeam: InsertTeam): Promise<Team> {
    const id = this.currentTeamId++;
    const team: Team = {
      ...insertTeam,
      id,
      isActive: insertTeam.isActive ?? true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.teams.set(id, team);
    return team;
  }

  async updateTeam(id: number, updates: Partial<InsertTeam>): Promise<Team> {
    const existing = this.teams.get(id);
    if (!existing) {
      throw new Error("Team not found");
    }
    const updated: Team = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    this.teams.set(id, updated);
    return updated;
  }

  async deleteTeam(id: number): Promise<void> {
    // Remove associated memberships and alert rules
    const memberships = Array.from(this.teamMemberships.values()).filter(m => m.teamId === id);
    memberships.forEach(m => this.teamMemberships.delete(m.id));
    
    const rules = Array.from(this.alertRules.values()).filter(r => r.teamId === id);
    rules.forEach(r => this.alertRules.delete(r.id));
    
    this.teams.delete(id);
  }

  async getTeamMemberships(teamId: number): Promise<TeamMembership[]> {
    return Array.from(this.teamMemberships.values()).filter(m => m.teamId === teamId);
  }

  async createTeamMembership(insertMembership: InsertTeamMembership): Promise<TeamMembership> {
    const id = this.currentMembershipId++;
    const membership: TeamMembership = {
      ...insertMembership,
      id,
      createdAt: new Date()
    };
    this.teamMemberships.set(id, membership);
    return membership;
  }

  async deleteTeamMembership(id: number): Promise<void> {
    this.teamMemberships.delete(id);
  }

  async getAlertRules(teamId?: number): Promise<AlertRule[]> {
    const rules = Array.from(this.alertRules.values());
    if (teamId) {
      return rules.filter(r => r.teamId === teamId);
    }
    return rules;
  }

  async createAlertRule(insertRule: InsertAlertRule): Promise<AlertRule> {
    const id = this.currentRuleId++;
    const rule: AlertRule = {
      ...insertRule,
      id,
      isActive: insertRule.isActive ?? true,
      createdAt: new Date()
    };
    this.alertRules.set(id, rule);
    return rule;
  }

  async updateAlertRule(id: number, updates: Partial<InsertAlertRule>): Promise<AlertRule> {
    const existing = this.alertRules.get(id);
    if (!existing) {
      throw new Error("Alert rule not found");
    }
    const updated: AlertRule = { ...existing, ...updates };
    this.alertRules.set(id, updated);
    return updated;
  }

  async deleteAlertRule(id: number): Promise<void> {
    this.alertRules.delete(id);
  }

  async getIncidents(limit = 50): Promise<Incident[]> {
    return Array.from(this.incidents.values())
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
      .slice(0, limit);
  }

  async getIncidentById(id: number): Promise<Incident | undefined> {
    return this.incidents.get(id);
  }

  async createIncident(insertIncident: InsertIncident): Promise<Incident> {
    const id = this.currentIncidentId++;
    const incident: Incident = {
      ...insertIncident,
      id,
      startedAt: insertIncident.startedAt || new Date(),
      duration: null,
      impactedRuns: insertIncident.impactedRuns || 0,
      assignedTo: null,
      assignedTeamId: null,
      resolution: null,
      resolvedAt: null
    };
    this.incidents.set(id, incident);
    return incident;
  }

  async updateIncident(id: number, updates: Partial<InsertIncident>): Promise<Incident> {
    const existing = this.incidents.get(id);
    if (!existing) {
      throw new Error("Incident not found");
    }
    const updated: Incident = { ...existing, ...updates };
    this.incidents.set(id, updated);
    return updated;
  }

  async getActiveIncidents(): Promise<Incident[]> {
    return Array.from(this.incidents.values()).filter(i => i.status === 'open');
  }

  async checkForNewIncidents(): Promise<void> {
    // Placeholder for incident detection logic
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  async getIncidents(limit = 50): Promise<Incident[]> {
    return await db
      .select()
      .from(incidents)
      .orderBy(desc(incidents.startedAt))
      .limit(limit);
  }

  async getIncidentById(id: number): Promise<Incident | undefined> {
    const [incident] = await db.select().from(incidents).where(eq(incidents.id, id));
    return incident || undefined;
  }

  async createIncident(insertIncident: InsertIncident): Promise<Incident> {
    const [incident] = await db.insert(incidents).values(insertIncident).returning();
    return incident;
  }

  async updateIncident(id: number, updates: Partial<InsertIncident>): Promise<Incident> {
    const [incident] = await db.update(incidents).set(updates).where(eq(incidents.id, id)).returning();
    return incident;
  }

  async getActiveIncidents(): Promise<Incident[]> {
    return await db
      .select()
      .from(incidents)
      .where(eq(incidents.status, 'open'));
  }

  async checkForNewIncidents(): Promise<void> {
    // Get sites that have recent failures
    const failedRuns = await db
      .select({
        siteId: journeyRuns.siteId,
        siteName: sites.name,
        startedAt: journeyRuns.startedAt,
        failedStage: journeyRuns.failedStage,
        errorMessage: journeyRuns.errorMessage
      })
      .from(journeyRuns)
      .innerJoin(sites, eq(journeyRuns.siteId, sites.id))
      .where(eq(journeyRuns.status, 'failed'))
      .orderBy(desc(journeyRuns.startedAt))
      .limit(10);

    for (const failedRun of failedRuns) {
      // Check if this site had any recent successful runs (indicating recovery)
      const recentSuccessfulRun = await db
        .select()
        .from(journeyRuns)
        .where(eq(journeyRuns.siteId, failedRun.siteId))
        .where(eq(journeyRuns.status, 'success'))
        .where(sql`${journeyRuns.startedAt} > ${failedRun.startedAt}`)
        .limit(1);

      // Check if there's already an open incident for this site
      const existingIncident = await db
        .select()
        .from(incidents)
        .where(eq(incidents.siteId, failedRun.siteId))
        .where(eq(incidents.status, 'open'))
        .limit(1);

      // If no recent success and no existing open incident, create new incident
      if (recentSuccessfulRun.length === 0 && existingIncident.length === 0) {
        const severity = failedRun.failedStage === 'guest-checkout' || failedRun.failedStage === 'checkout-complete' 
          ? 'critical' : 'high';

        await this.createIncident({
          siteId: failedRun.siteId,
          title: `${failedRun.siteName} Journey Failure`,
          description: `Customer journey failed at ${failedRun.failedStage?.replace('-', ' ') || 'unknown stage'}`,
          severity,
          affectedStage: failedRun.failedStage,
          errorMessage: failedRun.errorMessage,
          status: 'open'
        });
      }
    }
  }

  // Teams implementation
  async getTeams(): Promise<Team[]> {
    return await db.select().from(teams).orderBy(teams.name);
  }

  async getTeamById(id: number): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team || undefined;
  }

  async createTeam(insertTeam: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(insertTeam).returning();
    return team;
  }

  async updateTeam(id: number, updates: Partial<InsertTeam>): Promise<Team> {
    const [team] = await db.update(teams).set({
      ...updates,
      updatedAt: new Date()
    }).where(eq(teams.id, id)).returning();
    return team;
  }

  async deleteTeam(id: number): Promise<void> {
    await db.delete(teamMemberships).where(eq(teamMemberships.teamId, id));
    await db.delete(alertRules).where(eq(alertRules.teamId, id));
    await db.delete(teams).where(eq(teams.id, id));
  }

  // Team Memberships implementation
  async getTeamMemberships(teamId: number): Promise<TeamMembership[]> {
    return await db.select().from(teamMemberships).where(eq(teamMemberships.teamId, teamId));
  }

  async createTeamMembership(insertMembership: InsertTeamMembership): Promise<TeamMembership> {
    const [membership] = await db.insert(teamMemberships).values(insertMembership).returning();
    return membership;
  }

  async deleteTeamMembership(id: number): Promise<void> {
    await db.delete(teamMemberships).where(eq(teamMemberships.id, id));
  }

  // Alert Rules implementation
  async getAlertRules(teamId?: number): Promise<AlertRule[]> {
    const query = db.select().from(alertRules);
    if (teamId) {
      return await query.where(eq(alertRules.teamId, teamId));
    }
    return await query.orderBy(alertRules.id);
  }

  async createAlertRule(insertRule: InsertAlertRule): Promise<AlertRule> {
    const [rule] = await db.insert(alertRules).values(insertRule).returning();
    return rule;
  }

  async updateAlertRule(id: number, updates: Partial<InsertAlertRule>): Promise<AlertRule> {
    const [rule] = await db.update(alertRules).set(updates).where(eq(alertRules.id, id)).returning();
    return rule;
  }

  async deleteAlertRule(id: number): Promise<void> {
    await db.delete(alertRules).where(eq(alertRules.id, id));
  }

  async getSites(): Promise<Site[]> {
    return await db.select().from(sites).orderBy(sites.name);
  }

  async getSitesWithLatestRuns(): Promise<SiteWithLatestRun[]> {
    // Get all sites
    const allSites = await db.select().from(sites).orderBy(sites.name);
    
    // Get latest run for each site with steps
    const sitesWithRuns = await Promise.all(
      allSites.map(async (site) => {
        const latestRuns = await db
          .select()
          .from(journeyRuns)
          .where(eq(journeyRuns.siteId, site.id))
          .orderBy(desc(journeyRuns.startedAt))
          .limit(1);

        if (latestRuns.length === 0) {
          return site as SiteWithLatestRun;
        }

        const latestRun = latestRuns[0];
        const steps = await db
          .select()
          .from(journeySteps)
          .where(eq(journeySteps.runId, latestRun.id))
          .orderBy(journeySteps.id);

        return {
          ...site,
          latestRun: {
            ...latestRun,
            steps
          }
        } as SiteWithLatestRun;
      })
    );

    return sitesWithRuns;
  }

  async getSiteById(id: number): Promise<Site | undefined> {
    const result = await db.select().from(sites).where(eq(sites.id, id)).limit(1);
    return result[0];
  }

  async createSite(insertSite: InsertSite): Promise<Site> {
    const result = await db.insert(sites).values(insertSite).returning();
    return result[0];
  }

  async getJourneyStages(): Promise<JourneyStage[]> {
    return await db.select().from(journeyStages).orderBy(journeyStages.order);
  }

  async getJourneyRuns(siteId?: number, limit = 50): Promise<JourneyRun[]> {
    if (siteId) {
      return await db
        .select()
        .from(journeyRuns)
        .where(eq(journeyRuns.siteId, siteId))
        .orderBy(desc(journeyRuns.startedAt))
        .limit(limit);
    }
    
    return await db
      .select()
      .from(journeyRuns)
      .orderBy(desc(journeyRuns.startedAt))
      .limit(limit);
  }

  async getJourneyRunById(id: number): Promise<JourneyRun | undefined> {
    const result = await db.select().from(journeyRuns).where(eq(journeyRuns.id, id)).limit(1);
    return result[0];
  }

  async createJourneyRun(insertRun: InsertJourneyRun): Promise<JourneyRun> {
    const result = await db.insert(journeyRuns).values(insertRun).returning();
    return result[0];
  }

  async getJourneyStepsByRunId(runId: number): Promise<JourneyStep[]> {
    return await db
      .select()
      .from(journeySteps)
      .where(eq(journeySteps.runId, runId))
      .orderBy(journeySteps.id);
  }

  async createJourneyStep(insertStep: InsertJourneyStep): Promise<JourneyStep> {
    const result = await db.insert(journeySteps).values(insertStep).returning();
    return result[0];
  }

  async getDashboardMetrics(): Promise<DashboardMetrics | undefined> {
    const result = await db.select().from(dashboardMetrics).limit(1);
    return result[0];
  }

  async updateDashboardMetrics(insertMetrics: InsertDashboardMetrics): Promise<DashboardMetrics> {
    // Try to update existing metrics first
    const existing = await this.getDashboardMetrics();
    
    if (existing) {
      const result = await db
        .update(dashboardMetrics)
        .set(insertMetrics)
        .where(eq(dashboardMetrics.id, existing.id))
        .returning();
      return result[0];
    } else {
      const result = await db.insert(dashboardMetrics).values(insertMetrics).returning();
      return result[0];
    }
  }

  async getJourneyEvents(limit = 20): Promise<JourneyEvent[]> {
    // Get recent journey runs with site information
    const recentRuns = await db
      .select({
        runId: journeyRuns.id,
        siteName: sites.name,
        siteSlug: sites.slug,
        status: journeyRuns.status,
        createdAt: journeyRuns.startedAt
      })
      .from(journeyRuns)
      .innerJoin(sites, eq(journeyRuns.siteId, sites.id))
      .orderBy(desc(journeyRuns.startedAt))
      .limit(limit);

    // Transform to JourneyEvent format
    return recentRuns.map((run, index) => ({
      id: run.runId.toString(),
      siteName: run.siteName,
      siteSlug: run.siteSlug,
      status: run.status as 'success' | 'failed' | 'warning',
      title: `Journey ${run.status}`,
      description: `${run.siteName} journey completed with ${run.status} status`,
      timestamp: run.createdAt,
      stages: [
        { name: "Homepage", status: run.status as 'success' | 'failed' | 'warning' | 'skipped' },
        { name: "Product", status: run.status as 'success' | 'failed' | 'warning' | 'skipped' },
        { name: "Checkout", status: run.status as 'success' | 'failed' | 'warning' | 'skipped' }
      ]
    }));
  }
}

// Switch to MemStorage temporarily due to database connection issues
export const storage = new MemStorage();
