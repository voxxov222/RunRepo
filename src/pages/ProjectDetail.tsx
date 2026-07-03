import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useStore } from '@/store';
import { ExternalLink, Github, GitBranch, GitCommit, Clock, CheckCircle2, Loader2, PlayCircle, MoreHorizontal, Settings, Key, Trash2, X, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { Deployment } from '@/types';

function LogsModal({ deploymentId, onClose }: { deploymentId: string, onClose: () => void }) {
  const [logs, setLogs] = useState<{message: string, type: string}[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const eventSource = new EventSource(`/api/deployments/${deploymentId}/logs`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.message === 'DONE') {
        eventSource.close();
      } else {
        setLogs(prev => [...prev, data]);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [deploymentId]);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-[#0a0a0a] w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden border border-slate-800 flex flex-col h-[80vh]">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-[#111]">
          <div className="flex items-center gap-2 text-slate-300">
            <Terminal className="w-5 h-5" />
            <h3 className="font-mono text-sm">Build Logs</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 font-mono text-sm bg-black text-slate-300">
          {logs.map((log, index) => (
            <div key={index} className={cn("py-1", log.type === 'system' ? 'text-blue-400' : 'text-slate-300')}>
              <span className="text-slate-600 mr-4">{new Date().toISOString().split('T')[1].split('.')[0]}</span>
              {log.message}
            </div>
          ))}
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  );
}

export function ProjectDetail() {
  const { id } = useParams();
  const { projects, deployments, updateDeploymentStatus } = useStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'settings'>('overview');
  const [envVars, setEnvVars] = useState<{key: string, value: string}[]>([]);
  const [newEnvKey, setNewEnvKey] = useState('');
  const [newEnvVal, setNewEnvVal] = useState('');
  const [showLogs, setShowLogs] = useState<string | null>(null);
  
  const project = projects.find(p => p.id === id);
  const projectDeployments = deployments
    .filter(d => d.projectId === id)
    .sort((a, b) => b.createdAt - a.createdAt);

  const latestDeployment = projectDeployments[0];

  useEffect(() => {
    if (id) {
      fetch(`/api/projects/${id}/env`)
        .then(res => res.json())
        .then(data => setEnvVars(data))
        .catch(console.error);
    }
  }, [id]);

  const handleAddEnv = async () => {
    if (!newEnvKey || !newEnvVal) return;
    try {
      const res = await fetch(`/api/projects/${id}/env`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: newEnvKey, value: newEnvVal })
      });
      const data = await res.json();
      if (data.success) {
        setEnvVars(data.envs);
        setNewEnvKey('');
        setNewEnvVal('');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteEnv = async (key: string) => {
    try {
      const res = await fetch(`/api/projects/${id}/env/${key}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setEnvVars(data.envs);
      }
    } catch (error) {
      console.error(error);
    }
  };

  // Simulate deployment progress
  useEffect(() => {
    if (!latestDeployment) return;
    
    if (latestDeployment.status === 'QUEUED') {
      const t1 = setTimeout(() => {
        updateDeploymentStatus(latestDeployment.id, 'BUILDING');
      }, 2000);
      return () => clearTimeout(t1);
    }
    
    if (latestDeployment.status === 'BUILDING') {
      const t2 = setTimeout(() => {
        updateDeploymentStatus(latestDeployment.id, 'READY');
      }, 5000); // simulate build time
      return () => clearTimeout(t2);
    }
  }, [latestDeployment?.status, latestDeployment?.id, updateDeploymentStatus]);

  if (!project) {
    return <div className="text-center py-12">Project not found.</div>;
  }

  const StatusIcon = ({ status }: { status: Deployment['status'] }) => {
    switch (status) {
      case 'READY': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'BUILDING': return <Loader2 className="w-5 h-5 text-amber-500 animate-spin" />;
      case 'QUEUED': return <Clock className="w-5 h-5 text-slate-400" />;
      case 'ERROR': return <div className="w-5 h-5 rounded-full bg-red-500" />;
      default: return <div className="w-5 h-5 rounded-full bg-slate-300" />;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold tracking-tight text-black">{project.name}</h1>
            <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold uppercase tracking-wider border border-green-200">Production</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <span className="flex items-center gap-1 font-mono">
              <Github className="w-4 h-4" />
              {project.repository}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setShowLogs(latestDeployment?.id || null)} disabled={!latestDeployment}>
            View Logs
          </Button>
          <Button variant="primary">
            Deploy Branch <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-6 border-b border-slate-200 mb-6">
        <button 
          onClick={() => setActiveTab('overview')}
          className={cn("py-3 font-medium text-sm border-b-2 -mb-[1px] transition-colors", activeTab === 'overview' ? "border-black text-black" : "border-transparent text-slate-500 hover:text-slate-900")}
        >
          Overview
        </button>
        <button 
          onClick={() => setActiveTab('settings')}
          className={cn("py-3 font-medium text-sm border-b-2 -mb-[1px] transition-colors", activeTab === 'settings' ? "border-black text-black" : "border-transparent text-slate-500 hover:text-slate-900")}
        >
          <span className="flex items-center gap-2">
            <Settings className="w-4 h-4" /> Settings
          </span>
        </button>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Production Deployment Card */}
          <Card className="border-slate-200 overflow-hidden shadow-sm">
            <div className="border-b border-slate-100 bg-white p-4 flex items-center justify-between">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                Production Deployment
              </p>
            </div>
            <div className="p-6">
              {latestDeployment ? (
                <div className="flex flex-col md:flex-row gap-8">
                  <div className="flex-1 space-y-6">
                    <div className="flex items-center gap-3">
                      <StatusIcon status={latestDeployment.status} />
                      <div>
                        <div className="font-bold text-black flex items-center gap-2">
                          {latestDeployment.url || `${project.name}-preview.runrepo.app`}
                          <a href="#" className="text-slate-400 hover:text-black">
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                        <div className="text-sm text-slate-500 capitalize">
                          {latestDeployment.status === 'READY' ? 'Ready' : latestDeployment.status.toLowerCase()} • {formatDistanceToNow(latestDeployment.createdAt)} ago
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                      <div>
                        <span className="text-slate-500 block mb-1">Deployment</span>
                        <span className="font-mono text-slate-900">{latestDeployment.id.replace('dep_', '')}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-1">Domains</span>
                        <span className="text-slate-900">{latestDeployment.url || 'Generating...'}</span>
                      </div>
                      <div className="sm:col-span-2 bg-slate-50 p-3 rounded-md border border-slate-100">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <GitBranch className="w-4 h-4 text-slate-500" />
                            <span className="font-mono text-slate-900">{latestDeployment.branch}</span>
                            <GitCommit className="w-4 h-4 text-slate-500 ml-2" />
                            <span className="font-mono text-slate-900">{latestDeployment.commitHash}</span>
                          </div>
                        </div>
                        <div className="text-slate-700 font-medium">{latestDeployment.commitMessage}</div>
                      </div>
                    </div>
                  </div>
                  <div className="w-full md:w-[400px] h-[220px] rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center relative group">
                    <div className="absolute inset-0 bg-slate-50 group-hover:bg-slate-100 transition-colors flex items-center justify-center">
                      <PlayCircle className="w-12 h-12 text-slate-300 group-hover:text-slate-400 transition-colors" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-slate-500">No deployments found.</div>
              )}
            </div>
          </Card>

          {/* Deployments List */}
          <div className="space-y-4">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Deployment History</h3>
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <div className="divide-y divide-slate-50">
                {projectDeployments.map(dep => (
                  <div key={dep.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors bg-white">
                    <div className="flex items-center gap-4">
                      <StatusIcon status={dep.status} />
                      <div>
                        <div className="font-medium text-black flex items-center gap-2">
                          {dep.commitMessage}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 font-mono">
                          <span>{dep.commitHash}</span>
                          <span>&bull;</span>
                          <span>{dep.branch}</span>
                          <span className="font-sans ml-2 text-slate-500">{formatDistanceToNow(dep.createdAt)} ago</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="hidden sm:flex items-center gap-2">
                        <img src={dep.creator.avatar} alt={dep.creator.name} className="w-6 h-6 rounded-md" />
                      </div>
                      <button className="text-slate-400 hover:text-black p-2">
                        <MoreHorizontal className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-8">
          <Card className="border-slate-200 overflow-hidden shadow-sm">
            <div className="border-b border-slate-100 bg-white p-6 flex flex-col gap-2">
              <h2 className="text-xl font-bold flex items-center gap-2"><Key className="w-5 h-5" /> Environment Variables</h2>
              <p className="text-sm text-slate-500">Provide environment variables to your application at build time and runtime.</p>
            </div>
            
            <div className="p-6 bg-slate-50 space-y-4 border-b border-slate-100">
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <label className="text-xs font-medium text-slate-700 mb-1 block">Key</label>
                  <Input placeholder="e.g. DATABASE_URL" className="font-mono text-sm bg-white" value={newEnvKey} onChange={e => setNewEnvKey(e.target.value)} />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-medium text-slate-700 mb-1 block">Value</label>
                  <Input placeholder="e.g. postgres://..." className="font-mono text-sm bg-white" value={newEnvVal} onChange={e => setNewEnvVal(e.target.value)} />
                </div>
                <Button onClick={handleAddEnv} disabled={!newEnvKey || !newEnvVal}>Add Variable</Button>
              </div>
            </div>

            <div className="p-6">
              {envVars.length === 0 ? (
                <div className="text-center text-slate-500 py-4">No environment variables defined for this project.</div>
              ) : (
                <div className="border rounded-md divide-y divide-slate-100">
                  {envVars.map((env) => (
                    <div key={env.key} className="flex items-center justify-between p-3 hover:bg-slate-50">
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-sm text-slate-900">{env.key}</span>
                        <span className="font-mono text-xs text-slate-500 truncate max-w-sm">
                          {env.value.length > 20 ? env.value.substring(0, 20) + '...' : env.value}
                        </span>
                      </div>
                      <button 
                        onClick={() => handleDeleteEnv(env.key)} 
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
      
      {showLogs && (
        <LogsModal deploymentId={showLogs} onClose={() => setShowLogs(null)} />
      )}
    </div>
  );
}
