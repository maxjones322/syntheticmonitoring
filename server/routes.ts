import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all sites with their latest journey runs
  app.get("/api/sites", async (req, res) => {
    try {
      const sites = await storage.getSitesWithLatestRuns();
      res.json(sites);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch sites" });
    }
  });

  // Get dashboard metrics
  app.get("/api/metrics", async (req, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      if (!metrics) {
        return res.status(404).json({ message: "Metrics not found" });
      }
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  // Get journey events for timeline
  app.get("/api/journey-events", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const events = await storage.getJourneyEvents(limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch journey events" });
    }
  });

  // Get journey stages
  app.get("/api/stages", async (req, res) => {
    try {
      const stages = await storage.getJourneyStages();
      res.json(stages);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch journey stages" });
    }
  });

  // Get journey runs for a specific site
  app.get("/api/sites/:siteId/runs", async (req, res) => {
    try {
      const siteId = parseInt(req.params.siteId);
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const runs = await storage.getJourneyRuns(siteId, limit);
      res.json(runs);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch journey runs" });
    }
  });

  // Get journey steps for a specific run
  app.get("/api/runs/:runId/steps", async (req, res) => {
    try {
      const runId = parseInt(req.params.runId);
      const steps = await storage.getJourneyStepsByRunId(runId);
      res.json(steps);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch journey steps" });
    }
  });

  // Export incident report
  app.get("/api/export/report", async (req, res) => {
    try {
      const sites = await storage.getSitesWithLatestRuns();
      const events = await storage.getJourneyEvents(100);
      const metrics = await storage.getDashboardMetrics();

      const report = {
        generated_at: new Date().toISOString(),
        summary: metrics,
        sites: sites.map(site => ({
          name: site.name,
          status: site.latestRun?.status || 'unknown',
          last_run: site.latestRun?.startedAt,
          duration: site.latestRun?.totalDuration,
          error: site.latestRun?.errorMessage
        })),
        recent_events: events
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="thg-monitoring-report-${new Date().toISOString().split('T')[0]}.json"`);
      res.json(report);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
