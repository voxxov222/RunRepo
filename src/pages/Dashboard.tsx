import { Link } from 'react-router-dom';
import { Plus, Search, Github, Globe, MoreHorizontal, Command } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useStore } from '@/store';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function Dashboard() {
  const { projects, user, loadingAuth, login } = useStore();

  if (loadingAuth) {
    return <div className="py-24 text-center text-slate-500">Loading...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <Card className="p-8 text-center border-slate-200">
          <Github className="w-12 h-12 mx-auto mb-4 text-slate-900" />
          <h2 className="text-2xl font-bold tracking-tight mb-2">Welcome to RunRepo</h2>
          <p className="text-slate-500 mb-8 max-w-md mx-auto">
            Deploy your web applications seamlessly directly from GitHub repositories.
            Connect your account to get started.
          </p>
          <Button onClick={login} className="w-full sm:w-auto">
            Connect GitHub Account
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search repositories and projects..." 
            className="pl-9 bg-white border-slate-200"
          />
        </div>
        <div className="flex items-center gap-3">
          <Link to="/new">
            <Button className="bg-black text-white hover:bg-slate-800">
              <Plus className="w-4 h-4 mr-2" />
              Add New...
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <Link key={project.id} to={`/project/${project.id}`}>
            <div className="group rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 hover:shadow-sm transition-all duration-200 cursor-pointer flex flex-col h-full">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                    {/* Placeholder icon based on framework */}
                    {project.framework === 'Next.js' ? (
                      <span className="font-bold text-xs">N</span>
                    ) : (
                      <span className="font-bold text-xs text-blue-500">V</span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 group-hover:text-black transition-colors">
                      {project.name}
                    </h3>
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      {project.latestDeployment?.url}
                    </p>
                  </div>
                </div>
                <button className="text-slate-400 hover:text-slate-900 transition-colors opacity-0 group-hover:opacity-100">
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </div>
              
              <div className="mt-auto pt-4 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Github className="w-4 h-4" />
                  <span className="truncate">{project.repository}</span>
                </div>
                {project.latestDeployment && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="truncate font-mono text-xs">{project.latestDeployment.branch}</span>
                    <span>•</span>
                    <span className="truncate max-w-[120px]">{project.latestDeployment.commitMessage}</span>
                    <span>•</span>
                    <span className="whitespace-nowrap">
                      {formatDistanceToNow(project.latestDeployment.createdAt)} ago
                    </span>
                  </div>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
      
      {projects.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-slate-300 rounded-xl bg-white">
          <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-4">
            <Command className="w-6 h-6 text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No projects found</h3>
          <p className="text-slate-500 mb-6 max-w-md">
            Get started by importing a repository or choosing a template.
          </p>
          <Link to="/new">
            <Button>Import Project</Button>
          </Link>
        </div>
      )}
    </div>
  );
}

