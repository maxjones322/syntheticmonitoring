import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const sites = pgTable("sites", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull(),
  url: text("url").notNull(),
  color: text("color").notNull(),
  abbreviation: text("abbreviation").notNull(),
  isActive: boolean("is_active").notNull().default(true),
});

export const journeyStages = pgTable("journey_stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  order: integer("order").notNull(),
});

export const journeyRuns = pgTable("journey_runs", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").notNull().references(() => sites.id),
  status: text("status").notNull(), // 'success', 'failed', 'warning'
  totalDuration: real("total_duration"), // in seconds
  startedAt: timestamp("started_at").notNull(),
  completedAt: timestamp("completed_at"),
  failedStage: text("failed_stage"),
  errorMessage: text("error_message"),
  screenshotPath: text("screenshot_path"),
});

export const journeySteps = pgTable("journey_steps", {
  id: serial("id").primaryKey(),
  runId: integer("run_id").notNull().references(() => journeyRuns.id),
  stageSlug: text("stage_slug").notNull(),
  stageName: text("stage_name").notNull(),
  status: text("status").notNull(), // 'success', 'failed', 'warning', 'skipped'
  duration: real("duration"), // in seconds
  startedAt: timestamp("started_at").notNull(),
  completedAt: timestamp("completed_at"),
  screenshotPath: text("screenshot_path"),
  errorMessage: text("error_message"),
});

export const dashboardMetrics = pgTable("dashboard_metrics", {
  id: serial("id").primaryKey(),
  successRate: real("success_rate").notNull(),
  avgJourneyTime: real("avg_journey_time").notNull(),
  activeIncidents: integer("active_incidents").notNull(),
  totalSites: integer("total_sites").notNull(),
  lastUpdated: timestamp("last_updated").notNull(),
});

export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  alertType: text("alert_type", { enum: ["teams", "victorops", "servicedesk", "webhook"] }).notNull(),
  webhookUrl: text("webhook_url"),
  apiKey: text("api_key"),
  channelId: text("channel_id"),
  emailList: text("email_list"), // JSON array of emails
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow()
});

export const teamMemberships = pgTable("team_memberships", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id).notNull(),
  userEmail: text("user_email").notNull(),
  role: text("role", { enum: ["admin", "member"] }).default("member"),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const alertRules = pgTable("alert_rules", {
  id: serial("id").primaryKey(),
  teamId: integer("team_id").references(() => teams.id).notNull(),
  siteId: integer("site_id").references(() => sites.id),
  severity: text("severity", { enum: ["critical", "high", "medium", "low"] }),
  stages: text("stages"), // JSON array of stages to monitor
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().defaultNow()
});

export const incidents = pgTable("incidents", {
  id: serial("id").primaryKey(),
  siteId: integer("site_id").references(() => sites.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  severity: text("severity", { enum: ["critical", "high", "medium", "low"] }).notNull(),
  status: text("status", { enum: ["open", "investigating", "resolved"] }).notNull().default("open"),
  affectedStage: text("affected_stage"),
  errorMessage: text("error_message"),
  startedAt: timestamp("started_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  duration: integer("duration"), // in minutes
  impactedRuns: integer("impacted_runs").default(0),
  assignedTo: text("assigned_to"),
  assignedTeamId: integer("assigned_team_id").references(() => teams.id),
  resolution: text("resolution")
});

export const insertSiteSchema = createInsertSchema(sites).omit({ id: true });
export const insertJourneyRunSchema = createInsertSchema(journeyRuns).omit({ id: true });
export const insertJourneyStepSchema = createInsertSchema(journeySteps).omit({ id: true });
export const insertDashboardMetricsSchema = createInsertSchema(dashboardMetrics).omit({ id: true });
export const insertIncidentSchema = createInsertSchema(incidents).omit({ id: true });
export const insertTeamSchema = createInsertSchema(teams).omit({ id: true, createdAt: true, updatedAt: true });
export const insertTeamMembershipSchema = createInsertSchema(teamMemberships).omit({ id: true, createdAt: true });
export const insertAlertRuleSchema = createInsertSchema(alertRules).omit({ id: true, createdAt: true });

export type Site = typeof sites.$inferSelect;
export type JourneyRun = typeof journeyRuns.$inferSelect;
export type JourneyStep = typeof journeySteps.$inferSelect;
export type DashboardMetrics = typeof dashboardMetrics.$inferSelect;
export type JourneyStage = typeof journeyStages.$inferSelect;
export type Incident = typeof incidents.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TeamMembership = typeof teamMemberships.$inferSelect;
export type AlertRule = typeof alertRules.$inferSelect;

export type InsertSite = z.infer<typeof insertSiteSchema>;
export type InsertJourneyRun = z.infer<typeof insertJourneyRunSchema>;
export type InsertJourneyStep = z.infer<typeof insertJourneyStepSchema>;
export type InsertDashboardMetrics = z.infer<typeof insertDashboardMetricsSchema>;
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type InsertTeamMembership = z.infer<typeof insertTeamMembershipSchema>;
export type InsertAlertRule = z.infer<typeof insertAlertRuleSchema>;

// Extended types for frontend
export type SiteWithLatestRun = Site & {
  latestRun?: JourneyRun & {
    steps: JourneyStep[];
  };
};

export type JourneyEvent = {
  id: string;
  siteName: string;
  siteSlug: string;
  status: 'success' | 'failed' | 'warning';
  title: string;
  description: string;
  timestamp: Date;
  stages: Array<{
    name: string;
    status: 'success' | 'failed' | 'warning' | 'skipped';
  }>;
};
