import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import session from "express-session";

const PORT = 3000;

// In-memory data store for the backend
const backendStore = {
  projects: [
    {
      id: 'prj_a1b2c3d4',
      name: 'runrepo-landing',
      framework: 'Next.js',
      repository: 'toddwilliam420/runrepo-landing',
      updatedAt: Date.now() - 1000 * 60 * 5,
    },
    {
      id: 'prj_e5f6g7h8',
      name: 'ai-dashboard',
      framework: 'Vite',
      repository: 'toddwilliam420/ai-dashboard',
      updatedAt: Date.now() - 1000 * 60 * 60 * 2,
    }
  ],
  environmentVariables: {} as Record<string, { key: string, value: string }[]>,
  deployments: [] as any[]
};

async function startServer() {
  const app = express();
  
  app.use(express.json());

  // Configure session with secure cookies for iframe compatibility
  app.set("trust proxy", 1); // Trust first proxy
  app.use(
    session({
      secret: "runrepo-super-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: true,
        sameSite: 'none',
        httpOnly: true,
      },
    })
  );

  // --- API Routes ---

  // Auth Status
  app.get("/api/auth/status", (req, res) => {
    if ((req.session as any).user) {
      res.json({ authenticated: true, user: (req.session as any).user });
    } else {
      res.json({ authenticated: false });
    }
  });

  // OAuth URL Generation
  app.get("/api/auth/url", (req, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID?.replace(/['"]/g, '').trim() || 'dummy_client_id';
    const params = new URLSearchParams({
      client_id: clientId,
      scope: 'repo user',
    });
    // Omitting redirect_uri allows GitHub to use the callback URL configured in the OAuth App settings
    const authUrl = `https://github.com/login/oauth/authorize?${params.toString()}`;
    res.json({ url: authUrl });
  });

  // OAuth Callback Handler
  app.get(["/auth/callback", "/auth/callback/"], async (req, res) => {
    const { code } = req.query;
    
    if (!code) {
      return res.status(400).send("Authentication failed: No code provided.");
    }
    
    const clientId = process.env.GITHUB_CLIENT_ID?.replace(/['"]/g, '').trim();
    const clientSecret = process.env.GITHUB_CLIENT_SECRET?.replace(/['"]/g, '').trim();
    
    if (!clientId || !clientSecret) {
      return res.status(500).send("Authentication failed: GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is missing. If you are on Cloud Run, please re-deploy your app from AI Studio so it picks up the latest environment variables and code updates.");
    }
    
    try {
      // Exchange code for access token
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
        })
      });
      
      const tokenData = await tokenResponse.json();
      
      if (tokenData.error) {
        if (tokenData.error === 'Not Found' || tokenData.error === 'not_found') {
          throw new Error("GitHub could not find your OAuth App. Please double check that your GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in the AI Studio Settings panel are exactly as they appear in GitHub, with no extra spaces or quotes.");
        }
        throw new Error(`Token Error: ${tokenData.error_description || tokenData.error}`);
      }
      
      const accessToken = tokenData.access_token;
      
      if (!accessToken) {
        throw new Error(`No access token in response: ${JSON.stringify(tokenData)}`);
      }
      
      // Fetch user profile from GitHub
      const userResponse = await fetch('https://api.github.com/user', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
          'User-Agent': 'RunRepo-App'
        }
      });
      
      const userData = await userResponse.json();
      
      if (!userResponse.ok || userData.message) {
        throw new Error(`User API Error (${userResponse.status}): ${userData.message || JSON.stringify(userData)}`);
      }
      
      (req.session as any).user = {
        name: userData.name || userData.login,
        username: userData.login,
        avatar: userData.avatar_url,
        accessToken
      };
      
      res.send(`
        <html>
          <body>
            <script>
              if (window.opener) {
                window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            </script>
            <p>Authentication successful. This window should close automatically.</p>
          </body>
        </html>
      `);
    } catch (error) {
      console.error("OAuth Exchange Error:", error);
      res.status(500).send(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  });
  
  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  // Environment Variables API
  app.get("/api/projects", (req, res) => {
    res.json(backendStore.projects);
  });

  app.get("/api/deployments", (req, res) => {
    res.json(backendStore.deployments);
  });

  app.get("/api/projects/:id/env", (req, res) => {
    const { id } = req.params;
    const envs = backendStore.environmentVariables[id] || [];
    res.json(envs);
  });
  
  app.post("/api/projects/:id/env", (req, res) => {
    const { id } = req.params;
    const { key, value } = req.body;
    if (!backendStore.environmentVariables[id]) {
      backendStore.environmentVariables[id] = [];
    }
    // Update if exists, else add
    const existingIndex = backendStore.environmentVariables[id].findIndex(e => e.key === key);
    if (existingIndex >= 0) {
      backendStore.environmentVariables[id][existingIndex] = { key, value };
    } else {
      backendStore.environmentVariables[id].push({ key, value });
    }
    res.json({ success: true, envs: backendStore.environmentVariables[id] });
  });
  
  app.delete("/api/projects/:id/env/:key", (req, res) => {
    const { id, key } = req.params;
    if (backendStore.environmentVariables[id]) {
      backendStore.environmentVariables[id] = backendStore.environmentVariables[id].filter(e => e.key !== key);
    }
    res.json({ success: true, envs: backendStore.environmentVariables[id] || [] });
  });

  // GitHub Webhooks API
  app.post("/api/webhooks/github", (req, res) => {
    const event = req.headers['x-github-event'];
    
    if (event === 'push') {
      const { repository, head_commit, ref } = req.body;
      const repoFullName = repository?.full_name;
      
      const project = backendStore.projects.find(p => p.repository.toLowerCase() === repoFullName?.toLowerCase());
      
      if (project) {
        const branch = ref ? ref.replace('refs/heads/', '') : 'main';
        const newDeployment = {
          id: `dep_${Math.random().toString(36).substring(7)}`,
          projectId: project.id,
          status: 'QUEUED',
          commitMessage: head_commit?.message || 'Triggered via GitHub webhook',
          commitHash: head_commit?.id?.substring(0, 7) || 'unknown',
          branch: branch,
          createdAt: Date.now(),
          url: `${project.name}-${head_commit?.id?.substring(0, 7) || 'preview'}.runrepo.app`,
          creator: {
            name: head_commit?.author?.name || 'GitHub Webhook',
            avatar: 'https://github.com/identicons/github.png'
          }
        };
        
        backendStore.deployments.unshift(newDeployment);
        console.log(`Triggered new deployment ${newDeployment.id} for project ${project.id} via webhook.`);
      }
    }
    
    res.status(200).send({ received: true });
  });

  // Deployment Logs SSE
  app.get("/api/deployments/:id/logs", (req, res) => {
    const { id } = req.params;
    
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    
    // Send initial connection success
    res.write(`data: ${JSON.stringify({ message: 'Connected to build logs...', type: 'system' })}\n\n`);
    
    const logs = [
      "Cloning repository...",
      "Resolving dependencies...",
      "Running build script...",
      "Building Next.js application...",
      "Compiled successfully.",
      "Optimizing assets...",
      "Uploading build artifacts...",
      "Deployment ready!"
    ];
    
    let step = 0;
    const interval = setInterval(() => {
      if (step < logs.length) {
        res.write(`data: ${JSON.stringify({ message: logs[step], type: 'info', timestamp: Date.now() })}\n\n`);
        step++;
      } else {
        res.write(`data: ${JSON.stringify({ message: 'DONE', type: 'system' })}\n\n`);
        clearInterval(interval);
        res.end();
      }
    }, 1500); // Send a log every 1.5 seconds to simulate build
    
    req.on('close', () => {
      clearInterval(interval);
    });
  });

  // --- Vite Middleware (MUST be after API routes) ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
