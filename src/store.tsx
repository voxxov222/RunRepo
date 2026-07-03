import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Project, Deployment } from './types';

interface User {
  name: string;
  username: string;
  avatar: string;
}

interface StoreState {
  user: User | null;
  loadingAuth: boolean;
  projects: Project[];
  deployments: Deployment[];
  addProject: (project: Project) => void;
  addDeployment: (deployment: Deployment) => void;
  updateDeploymentStatus: (id: string, status: Deployment['status']) => void;
  login: () => void;
  logout: () => void;
}

const StoreContext = createContext<StoreState | undefined>(undefined);

// Initial mock data to give the Vercel feel
const MOCK_PROJECTS: Project[] = [
  {
    id: 'prj_a1b2c3d4',
    name: 'runrepo-landing',
    framework: 'Next.js',
    repository: 'toddwilliam420/runrepo-landing',
    updatedAt: Date.now() - 1000 * 60 * 5, // 5 mins ago
  },
  {
    id: 'prj_e5f6g7h8',
    name: 'ai-dashboard',
    framework: 'Vite',
    repository: 'toddwilliam420/ai-dashboard',
    updatedAt: Date.now() - 1000 * 60 * 60 * 2, // 2 hours ago
  }
];

const MOCK_DEPLOYMENTS: Deployment[] = [
  {
    id: 'dep_123456',
    projectId: 'prj_a1b2c3d4',
    status: 'READY',
    commitMessage: 'Update hero section copy and fix typo',
    commitHash: 'a1b2c3d',
    branch: 'main',
    createdAt: Date.now() - 1000 * 60 * 5,
    durationMs: 45000,
    url: 'runrepo-landing-a1b2c3d-toddwilliam420.runrepo.app',
    creator: {
      name: 'Todd William',
      avatar: 'https://github.com/identicons/todd.png'
    }
  },
  {
    id: 'dep_789012',
    projectId: 'prj_e5f6g7h8',
    status: 'READY',
    commitMessage: 'Integrate Gemini interactions API',
    commitHash: 'f4e3d2c',
    branch: 'main',
    createdAt: Date.now() - 1000 * 60 * 60 * 2,
    durationMs: 32000,
    url: 'ai-dashboard-f4e3d2c-toddwilliam420.runrepo.app',
    creator: {
      name: 'Todd William',
      avatar: 'https://github.com/identicons/todd.png'
    }
  }
];

export function StoreProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [projects, setProjects] = useState<Project[]>(MOCK_PROJECTS);
  const [deployments, setDeployments] = useState<Deployment[]>(MOCK_DEPLOYMENTS);

  const fetchBackendData = async () => {
    try {
      const [projectsRes, depsRes] = await Promise.all([
        fetch('/api/projects'),
        fetch('/api/deployments')
      ]);
      if (projectsRes.ok) {
        const p = await projectsRes.json();
        setProjects(p.length ? p : MOCK_PROJECTS);
      }
      if (depsRes.ok) {
        const d = await depsRes.json();
        if (d.length > 0) {
          // Merge mock deployments and backend deployments if needed, or just use backend
          setDeployments(prev => {
            const newDeps = [...d];
            // Just for demo purposes, keep the mock ones if they aren't duplicates
            MOCK_DEPLOYMENTS.forEach(md => {
              if (!newDeps.find(nd => nd.id === md.id)) newDeps.push(md);
            });
            return newDeps;
          });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/status');
      const data = await res.json();
      if (data.authenticated) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingAuth(false);
    }
  };

  useEffect(() => {
    checkAuth();
    fetchBackendData();
    const interval = setInterval(fetchBackendData, 5000);

    const handleMessage = (event: MessageEvent) => {
      // Validate origin is from AI Studio preview or localhost
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        checkAuth();
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      clearInterval(interval);
    };
  }, []);

  const login = async () => {
    try {
      const response = await fetch('/api/auth/url');
      if (!response.ok) throw new Error('Failed to get auth URL');
      const { url } = await response.json();

      const authWindow = window.open(url, 'oauth_popup', 'width=600,height=700');
      if (!authWindow) {
        alert('Please allow popups for this site to connect your account.');
      }
    } catch (error) {
      console.error('OAuth error:', error);
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const addProject = (project: Project) => {
    setProjects(prev => [project, ...prev]);
  };

  const addDeployment = (deployment: Deployment) => {
    setDeployments(prev => [deployment, ...prev]);
  };

  const updateDeploymentStatus = (id: string, status: Deployment['status']) => {
    setDeployments(prev => prev.map(d => d.id === id ? { ...d, status } : d));
  };

  // Compute latest deployments for projects dynamically
  const projectsWithLatest = projects.map(p => ({
    ...p,
    latestDeployment: deployments.find(d => d.projectId === p.id)
  }));

  return (
    <StoreContext.Provider value={{
      user,
      loadingAuth,
      projects: projectsWithLatest,
      deployments,
      addProject,
      addDeployment,
      updateDeploymentStatus,
      login,
      logout
    }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}
