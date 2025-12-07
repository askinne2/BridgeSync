import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes, initializeServices, cacheService, syncService, givebutterAPI } from "./routes";
import { serveStatic } from "./static";
import { createServer } from "http";
import cron from "node-cron";

const app = express();
const httpServer = createServer(app);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}

app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);

app.use(express.urlencoded({ extended: false }));

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Initialize API services
  log('[Server] Initializing services...');
  const services = initializeServices();
  
  // Initialize cache from database or refresh from APIs
  log('[Server] Loading eTapestry cache...');
  try {
    await services.cacheService.loadCacheFromDatabase();
    
    // Check if cache needs refresh
    if (services.cacheService.shouldRefreshCache()) {
      log('[Server] Cache is stale, refreshing from eTapestry API...');
      await services.cacheService.initializeCache();
    } else {
      log('[Server] Cache loaded successfully from database');
    }
  } catch (error) {
    console.error('[Server] Error loading cache:', error);
  }

  // Register API routes
  registerRoutes(app);

  // Setup scheduled sync job (every hour at :05)
  log('[Server] Setting up scheduled sync job...');
  cron.schedule('5 * * * *', async () => {
    log('[Cron] Starting hourly sync job');
    
    try {
      // Get transactions from last 2 hours
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const transactions = await givebutterAPI.getTransactions(twoHoursAgo, 100);

      if (transactions.length > 0) {
        log(`[Cron] Found ${transactions.length} transactions to sync`);
        const result = await syncService.syncTransactions(transactions);
        log(`[Cron] Sync complete: ${JSON.stringify(result)}`);
      } else {
        log('[Cron] No new transactions found');
      }
    } catch (error) {
      console.error('[Cron] Error in scheduled sync:', error);
    }
  });

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port}`);
      log(`📊 Dashboard: http://localhost:${port}`);
      log(`🔗 Webhook endpoint: http://localhost:${port}/api/webhook/givebutter`);
    },
  );
})();
