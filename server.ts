import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import http from "http";
import https from "https";
import cors from "cors";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

async function startServer() {
  dotenv.config();
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Use PORT 3000 inside sandboxed developer containers, but let user override (e.g., to 443 on Windows)
  const PORT = process.env.PORT || 3000;
  const DATA_DIR = path.join(process.cwd(), "data");
  const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");
  const LOGS_FILE = path.join(DATA_DIR, "logs.json");
  const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");

  // Ensure data directory exists
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Helpers for reading/writing database JSON files
  const readData = (filePath: string, defaultValue: any) => {
    try {
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2), "utf-8");
        return defaultValue;
      }
      const data = fs.readFileSync(filePath, "utf-8");
      return JSON.parse(data);
    } catch (err) {
      console.error(`Error reading ${filePath}:`, err);
      return defaultValue;
    }
  };

  const writeData = (filePath: string, data: any) => {
    try {
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
    } catch (err) {
      console.error(`Error writing to ${filePath}:`, err);
    }
  };

  // Central Database API Endpoints
  app.get("/api/products", (_req: Request, res: Response) => {
    const products = readData(PRODUCTS_FILE, []);
    res.json(products);
  });

  app.post("/api/products", (req: Request, res: Response) => {
    writeData(PRODUCTS_FILE, req.body);
    res.json({ success: true });
  });

  app.get("/api/logs", (_req: Request, res: Response) => {
    const logs = readData(LOGS_FILE, []);
    res.json(logs);
  });

  app.post("/api/logs", (req: Request, res: Response) => {
    writeData(LOGS_FILE, req.body);
    res.json({ success: true });
  });

  app.get("/api/settings", (_req: Request, res: Response) => {
    const settings = readData(SETTINGS_FILE, {
      restrictLength: true,
      allowedLengths: [13, 17],
      soundEnabled: true,
      scanMode: "incoming"
    });
    res.json(settings);
  });

  app.post("/api/settings", (req: Request, res: Response) => {
    writeData(SETTINGS_FILE, req.body);
    res.json({ success: true });
  });

  app.post("/api/clear-all", (_req: Request, res: Response) => {
    writeData(PRODUCTS_FILE, []);
    writeData(LOGS_FILE, []);
    writeData(SETTINGS_FILE, {
      restrictLength: true,
      allowedLengths: [13, 17],
      soundEnabled: true,
      scanMode: "incoming"
    });
    res.json({ success: true });
  });

  // Vite middleware for developers vs static build for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Determine HTTPS Configuration based on user's SSL environment variables
  const sslKeyPath = process.env.SSL_KEY_PATH;
  const sslCertPath = process.env.SSL_CERT_PATH;
  const useHttpsOption = process.env.USE_HTTPS === "true";

  const hasCertFiles = !!(
    sslKeyPath &&
    sslCertPath &&
    fs.existsSync(sslKeyPath) &&
    fs.existsSync(sslCertPath)
  );

  let server;
  if (useHttpsOption) {
    if (hasCertFiles && sslKeyPath && sslCertPath) {
      try {
        const options = {
          key: fs.readFileSync(sslKeyPath),
          cert: fs.readFileSync(sslCertPath),
        };
        server = https.createServer(options, app);
        console.log(`🔒 SSL SECURITY: Successfully loaded SSL certificates. HTTPS mode is enabled.`);
      } catch (err: any) {
        console.error("❌ SSL Certificate Load Error: Could not read cert files. Falling back to HTTP.", err.message);
        server = http.createServer(app);
      }
    } else {
      console.warn("⚠️ HTTPS mode was requested (USE_HTTPS=true) but valid certificate files were not found on disk. Falling back to HTTP.");
      server = http.createServer(app);
    }
  } else {
    server = http.createServer(app);
  }

  server.listen(Number(PORT), "0.0.0.0", () => {
    const protocol = (useHttpsOption && hasCertFiles) ? "https" : "http";
    console.log(`🚀 Warehouse Application listening at: ${protocol}://localhost:${PORT}`);
  });
}

startServer();
