export type DeploymentStatus = 'QUEUED' | 'BUILDING' | 'READY' | 'ERROR' | 'CANCELED';

export interface Deployment {
  id: string;
  projectId: string;
  status: DeploymentStatus;
  commitMessage: string;
  commitHash: string;
  branch: string;
  createdAt: number;
  durationMs?: number;
  url?: string;
  creator: {
    name: string;
    avatar: string;
  };
}

export interface Project {
  id: string;
  name: string;
  framework: string;
  repository: string;
  updatedAt: number;
  latestDeployment?: Deployment;
}

export interface GithubRepo {
  id: string;
  name: string;
  fullName: string;
  private: boolean;
  updatedAt: string;
}
