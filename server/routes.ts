import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertIncidentSchema, insertTeamSchema, insertTeamMembershipSchema, insertAlertRuleSchema } from "@shared/schema";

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

  // Incidents endpoints
  app.get("/api/incidents", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const incidents = await storage.getIncidents(limit);
      res.json(incidents);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/incidents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const incident = await storage.getIncidentById(id);
      if (!incident) {
        return res.status(404).json({ message: "Incident not found" });
      }
      res.json(incident);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/incidents", async (req, res) => {
    try {
      const result = insertIncidentSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid incident data", errors: result.error.issues });
      }
      const incident = await storage.createIncident(result.data);
      res.status(201).json(incident);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/incidents/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const incident = await storage.updateIncident(id, req.body);
      res.json(incident);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/incidents/check", async (req, res) => {
    try {
      await storage.checkForNewIncidents();
      res.json({ message: "Incident check completed" });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Teams endpoints
  app.get("/api/teams", async (req, res) => {
    try {
      const teams = await storage.getTeams();
      res.json(teams);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/teams/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const team = await storage.getTeamById(id);
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }
      res.json(team);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/teams", async (req, res) => {
    try {
      const result = insertTeamSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid team data", errors: result.error.issues });
      }
      const team = await storage.createTeam(result.data);
      res.status(201).json(team);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/teams/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const team = await storage.updateTeam(id, req.body);
      res.json(team);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/teams/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTeam(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Team Memberships endpoints
  app.get("/api/teams/:teamId/members", async (req, res) => {
    try {
      const teamId = parseInt(req.params.teamId);
      const memberships = await storage.getTeamMemberships(teamId);
      res.json(memberships);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/teams/:teamId/members", async (req, res) => {
    try {
      const teamId = parseInt(req.params.teamId);
      const result = insertTeamMembershipSchema.safeParse({ ...req.body, teamId });
      if (!result.success) {
        return res.status(400).json({ message: "Invalid membership data", errors: result.error.issues });
      }
      const membership = await storage.createTeamMembership(result.data);
      res.status(201).json(membership);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/team-memberships/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTeamMembership(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Alert Rules endpoints
  app.get("/api/alert-rules", async (req, res) => {
    try {
      const teamId = req.query.teamId ? parseInt(req.query.teamId as string) : undefined;
      const rules = await storage.getAlertRules(teamId);
      res.json(rules);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/alert-rules", async (req, res) => {
    try {
      const result = insertAlertRuleSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid alert rule data", errors: result.error.issues });
      }
      const rule = await storage.createAlertRule(result.data);
      res.status(201).json(rule);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/alert-rules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const rule = await storage.updateAlertRule(id, req.body);
      res.json(rule);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/alert-rules/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteAlertRule(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: error.message });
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
