import { db } from "./db";
import { sites, journeyStages, journeyRuns, journeySteps, dashboardMetrics, incidents } from "@shared/schema";

async function seedDatabase() {
  console.log("🌱 Seeding database...");

  try {
    // Clear existing data
    await db.delete(journeySteps);
    await db.delete(journeyRuns);
    await db.delete(incidents);
    await db.delete(dashboardMetrics);
    await db.delete(sites);
    await db.delete(journeyStages);

    // Insert journey stages
    console.log("  📋 Adding journey stages...");
    const stages = await db.insert(journeyStages).values([
      { name: "Homepage Load", slug: "homepage-load", order: 1 },
      { name: "Product Page", slug: "product-page", order: 2 },
      { name: "Add to Basket", slug: "add-to-basket", order: 3 },
      { name: "View Basket", slug: "view-basket", order: 4 },
      { name: "Guest Checkout", slug: "guest-checkout", order: 5 },
      { name: "Checkout Complete", slug: "checkout-complete", order: 6 }
    ]).returning();

    // Insert sites
    console.log("  🏢 Adding THG sites...");
    const siteRecords = await db.insert(sites).values([
      {
        name: "Lookfantastic",
        slug: "lookfantastic",
        category: "Beauty",
        url: "https://www.lookfantastic.com",
        color: "#FF6B9D",
        abbreviation: "LF",
        isActive: true
      },
      {
        name: "Myprotein",
        slug: "myprotein",
        category: "Sports Nutrition",
        url: "https://www.myprotein.com",
        color: "#0080FF",
        abbreviation: "MP",
        isActive: true
      },
      {
        name: "Coggles",
        slug: "coggles",
        category: "Fashion",
        url: "https://www.coggles.com",
        color: "#FFB366",
        abbreviation: "CG",
        isActive: true
      },
      {
        name: "Myvitamins",
        slug: "myvitamins",
        category: "Health",
        url: "https://www.myvitamins.com",
        color: "#66FFB2",
        abbreviation: "MV",
        isActive: true
      },
      {
        name: "Speedo",
        slug: "speedo",
        category: "Swimwear",
        url: "https://www.speedo.com",
        color: "#6B8EFF",
        abbreviation: "SP",
        isActive: true
      },
      {
        name: "All Beauty",
        slug: "allbeauty",
        category: "Beauty",
        url: "https://www.allbeauty.com",
        color: "#FF66E6",
        abbreviation: "AB",
        isActive: true
      },
      {
        name: "Cult Beauty",
        slug: "cultbeauty",
        category: "Beauty",
        url: "https://www.cultbeauty.co.uk",
        color: "#FF8066",
        abbreviation: "CB",
        isActive: true
      },
      {
        name: "Dermstore",
        slug: "dermstore",
        category: "Skincare",
        url: "https://www.dermstore.com",
        color: "#80FF66",
        abbreviation: "DS",
        isActive: true
      }
    ]).returning();

    // Generate sample journey runs for the last 24 hours
    console.log("  🚀 Generating sample journey runs...");
    const now = new Date();
    const hoursAgo24 = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    for (const site of siteRecords) {
      // Generate 12 runs over 24 hours (every 2 hours)
      for (let i = 0; i < 12; i++) {
        const startTime = new Date(hoursAgo24.getTime() + i * 2 * 60 * 60 * 1000);
        
        // Simulate different outcomes
        let status: 'success' | 'failed' | 'warning' = 'success';
        let totalDuration = 10 + Math.random() * 8; // 10-18 seconds
        let failedStage: string | null = null;
        let errorMessage: string | null = null;
        
        // Add some failures and warnings
        if (site.slug === 'coggles' && i % 4 === 0) {
          status = 'failed';
          failedStage = 'add-to-basket';
          errorMessage = 'Timeout error at Add to Basket stage';
          totalDuration = 0;
        } else if (site.slug === 'dermstore' && i % 3 === 0) {
          status = 'warning';
          totalDuration = 25 + Math.random() * 10; // Slow performance
        } else if (Math.random() < 0.1) {
          status = Math.random() < 0.7 ? 'warning' : 'failed';
          if (status === 'failed') {
            failedStage = 'guest-checkout';
            errorMessage = 'Payment gateway timeout';
            totalDuration = 0;
          } else {
            totalDuration = 20 + Math.random() * 15;
          }
        }

        const completedAt = status === 'failed' ? null : new Date(startTime.getTime() + totalDuration * 1000);

        const [run] = await db.insert(journeyRuns).values({
          siteId: site.id,
          status,
          totalDuration: status === 'failed' ? null : totalDuration,
          startedAt: startTime,
          completedAt,
          failedStage,
          errorMessage,
          screenshotPath: status === 'failed' ? `/screenshots/${site.slug}/error-${Date.now()}.png` : 
                         `/screenshots/${site.slug}/success-${Date.now()}.png`
        }).returning();

        // Generate journey steps for this run
        const stepsToGenerate = status === 'failed' ? 
          stages.slice(0, stages.findIndex(s => s.slug === failedStage) + 1) : 
          stages;

        for (let stepIndex = 0; stepIndex < stepsToGenerate.length; stepIndex++) {
          const stage = stepsToGenerate[stepIndex];
          const stepStartTime = new Date(startTime.getTime() + stepIndex * 2000);
          
          let stepStatus: 'success' | 'failed' | 'warning' | 'skipped' = 'success';
          let stepDuration = 1.5 + Math.random() * 3; // 1.5-4.5 seconds
          let stepError: string | null = null;

          if (status === 'failed' && stage.slug === failedStage) {
            stepStatus = 'failed';
            stepError = errorMessage;
            stepDuration = 0;
          } else if (status === 'failed' && stepIndex > stages.findIndex(s => s.slug === failedStage)) {
            stepStatus = 'skipped';
            stepDuration = 0;
          } else if (status === 'warning' && stage.slug === 'checkout-complete') {
            stepStatus = 'warning';
            stepDuration = 8 + Math.random() * 5; // Slow checkout
          }

          await db.insert(journeySteps).values({
            runId: run.id,
            stageSlug: stage.slug,
            stageName: stage.name,
            status: stepStatus,
            duration: stepStatus === 'skipped' ? null : stepDuration,
            startedAt: stepStartTime,
            completedAt: stepStatus === 'skipped' ? null : new Date(stepStartTime.getTime() + stepDuration * 1000),
            screenshotPath: `/screenshots/${site.slug}/${stage.slug}-${Date.now()}.png`,
            errorMessage: stepError
          });
        }
      }
    }

    // Insert dashboard metrics
    console.log("  📊 Adding dashboard metrics...");
    await db.insert(dashboardMetrics).values({
      successRate: 94.2,
      avgJourneyTime: 12.4,
      activeIncidents: 2,
      totalSites: siteRecords.length,
      lastUpdated: now
    });

    // Seed some sample incidents
    console.log("  🚨 Adding sample incidents...");
    
    // Create a resolved incident from yesterday
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(14, 30, 0, 0);
    
    const resolvedIncident = await db.insert(incidents).values({
      siteId: siteRecords[0].id, // LookFantastic
      title: 'LookFantastic Checkout Process Failure',
      description: 'Multiple customers reported inability to complete checkout process',
      severity: 'high',
      affectedStage: 'guest-checkout',
      errorMessage: 'Payment gateway timeout error',
      status: 'resolved',
      startedAt: yesterday,
      resolvedAt: new Date(yesterday.getTime() + 2.5 * 60 * 60 * 1000), // Resolved 2.5 hours later
      duration: 150, // 2.5 hours in minutes
      assignedTo: 'Sarah Mitchell',
      resolution: 'Payment gateway configuration updated and performance optimized'
    }).returning();

    // Create an open incident from 30 minutes ago
    const thirtyMinsAgo = new Date();
    thirtyMinsAgo.setMinutes(thirtyMinsAgo.getMinutes() - 30);
    
    const openIncident = await db.insert(incidents).values({
      siteId: siteRecords[1].id, // Myprotein
      title: 'Myprotein Product Page Loading Issues',
      description: 'Significant delays in product page loading affecting user experience',
      severity: 'medium',
      affectedStage: 'product-page',
      errorMessage: 'Database connection timeout on product queries',
      status: 'open',
      startedAt: thirtyMinsAgo,
      assignedTo: 'Tom Rodriguez'
    }).returning();

    // Create an investigating incident from 2 hours ago
    const twoHoursAgo = new Date();
    twoHoursAgo.setHours(twoHoursAgo.getHours() - 2);
    
    const investigatingIncident = await db.insert(incidents).values({
      siteId: siteRecords[7].id, // Dermstore
      title: 'Dermstore Search Functionality Degraded',
      description: 'Search results showing inconsistent or incomplete product listings',
      severity: 'medium',
      affectedStage: 'homepage',
      errorMessage: 'Elasticsearch indexing lag detected',
      status: 'investigating',
      startedAt: twoHoursAgo,
      assignedTo: 'Alex Chen'
    }).returning();

    console.log(`  ✅ Created ${resolvedIncident.length + openIncident.length + investigatingIncident.length} sample incidents`);

    console.log("✅ Database seeded successfully!");
    
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase()
    .then(() => {
      console.log("🎉 Seeding complete!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}

export { seedDatabase };