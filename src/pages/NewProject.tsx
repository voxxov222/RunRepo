import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github, Search, Lock, ChevronRight, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { useStore } from '@/store';

const MOCK_REPOS = [
  { id: '1', name: 'portfolio-v2', private: false, updatedAt: '2 hours ago' },
  { id: '2', name: 'runrepo-landing', private: true, updatedAt: '5 hours ago' },
  { id: '3', name: 'nextjs-saas-starter', private: false, updatedAt: '1 day ago' },
  { id: '4', name: 'api-gateway', private: true, updatedAt: '3 days ago' },
];

export function NewProject() {
  const navigate = useNavigate();
  const { addProject, addDeployment } = useStore();
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState<string | null>(null);

  const handleImport = (repo: typeof MOCK_REPOS[0]) => {
    setImporting(repo.id);
    
    // Simulate network delay and deployment initialization
    setTimeout(() => {
      const projectId = `prj_${Math.random().toString(36).substring(7)}`;
      
      addProject({
        id: projectId,
        name: repo.name,
        framework: 'Next.js',
        repository: `toddwilliam420/${repo.name}`,
        updatedAt: Date.now()
      });
      
      addDeployment({
        id: `dep_${Math.random().toString(36).substring(7)}`,
        projectId: projectId,
        status: 'QUEUED',
        commitMessage: 'Initial commit from RunRepo',
        commitHash: 'init123',
        branch: 'main',
        createdAt: Date.now(),
        creator: {
          name: 'Todd William',
          avatar: 'https://github.com/identicons/todd.png'
        }
      });
      
      navigate(`/project/${projectId}`);
    }, 1500);
  };

  const filteredRepos = MOCK_REPOS.filter(repo => 
    repo.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-black mb-2">Let's build something new.</h1>
        <p className="text-slate-500">To deploy a new Project, import an existing Git Repository or get started with a Template.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
        <div className="md:col-span-3 space-y-4">
          <Card className="overflow-hidden border-slate-200 shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <Github className="w-5 h-5" />
                Import Git Repository
              </div>
            </div>
            
            <div className="p-4 border-b border-slate-100 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input 
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..." 
                  className="pl-9 bg-slate-100 border-transparent focus:bg-white" 
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
              {filteredRepos.map(repo => (
                <div key={repo.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center">
                      <Github className="w-4 h-4 text-slate-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900">toddwilliam420 / {repo.name}</span>
                        {repo.private && <Lock className="w-3 h-3 text-slate-400" />}
                      </div>
                      <div className="text-xs text-slate-500">{repo.updatedAt}</div>
                    </div>
                  </div>
                  <Button 
                    size="sm"
                    variant={importing === repo.id ? 'outline' : 'secondary'}
                    onClick={() => handleImport(repo)}
                    disabled={importing !== null}
                    className="min-w-[80px]"
                  >
                    {importing === repo.id ? (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                    ) : (
                      'Import'
                    )}
                  </Button>
                </div>
              ))}
              
              {filteredRepos.length === 0 && (
                <div className="p-8 text-center text-slate-500">
                  No repositories found matching "{search}"
                </div>
              )}
            </div>
          </Card>
          
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="text-slate-400">Can't find your repository?</span>
            <button className="text-black hover:underline">Configure GitHub App</button>
          </div>
        </div>
        
        <div className="md:col-span-2">
          <Card className="p-6 border-slate-200 shadow-sm">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Clone Template</h3>
            <div className="space-y-4">
              <div className="group border border-slate-200 rounded-lg overflow-hidden cursor-pointer hover:border-slate-300 transition-colors">
                <div className="h-32 bg-gradient-to-br from-slate-900 to-slate-800 p-4 flex items-end">
                  <span className="text-white font-bold">Next.js Boilerplate</span>
                </div>
              </div>
              <div className="group border border-slate-200 rounded-lg overflow-hidden cursor-pointer hover:border-slate-300 transition-colors">
                <div className="h-32 bg-gradient-to-br from-indigo-600 to-purple-600 p-4 flex items-end">
                  <span className="text-white font-bold">Vite + React</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
