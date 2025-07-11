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

export const insertSiteSchema = createInsertSchema(sites).omit({ id: true });
export const insertJourneyRunSchema = createInsertSchema(journeyRuns).omit({ id: true });
export const insertJourneyStepSchema = createInsertSchema(journeySteps).omit({ id: true });
export const insertDashboardMetricsSchema = createInsertSchema(dashboardMetrics).omit({ id: true });

export type Site = typeof sites.$inferSelect;
export type JourneyRun = typeof journeyRuns.$inferSelect;
export type JourneyStep = typeof journeySteps.$inferSelect;
export type DashboardMetrics = typeof dashboardMetrics.$inferSelect;
export type JourneyStage = typeof journeyStages.$inferSelect;

export type InsertSite = z.infer<typeof insertSiteSchema>;
export type InsertJourneyRun = z.infer<typeof insertJourneyRunSchema>;
export type InsertJourneyStep = z.infer<typeof insertJourneyStepSchema>;
export type InsertDashboardMetrics = z.infer<typeof insertDashboardMetricsSchema>;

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
