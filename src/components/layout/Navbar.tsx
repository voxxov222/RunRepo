import { Link, useLocation } from 'react-router-dom';
import { Triangle, Search, Bell, Menu, Github } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/store';
import { Button } from '@/components/ui/Button';

export function Navbar() {
  const location = useLocation();
  const { user, login, logout } = useStore();
  
  const navItems = [
    { name: 'Overview', path: '/' },
    { name: 'Integrations', path: '#' },
    { name: 'Activity', path: '#' },
    { name: 'Domains', path: '#' },
    { name: 'Usage', path: '#' },
    { name: 'Settings', path: '#' },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full bg-white border-b border-slate-200 shrink-0">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="flex items-center justify-center w-8 h-8 bg-black rounded-md text-white group-hover:bg-slate-800 transition-colors">
                <Triangle className="w-4 h-4 fill-current" />
              </div>
              <span className="text-xl font-bold tracking-tight text-black">RunRepo</span>
            </Link>
            
            {user && (
              <div className="hidden md:flex items-center gap-2 text-sm text-slate-500 font-medium">
                <span className="text-slate-300">/</span>
                <div className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-slate-100 cursor-pointer transition-colors">
                  <img src={user.avatar} alt={user.name} className="w-5 h-5 rounded-full" />
                  <span className="text-slate-900">{user.username}</span>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <div className="hidden md:flex relative w-64">
                  <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                    <Search className="w-4 h-4 text-slate-400" />
                  </div>
                  <input type="text" className="w-full pl-10 pr-4 py-1.5 bg-slate-100 border-transparent rounded-full text-sm focus:bg-white focus:ring-1 focus:ring-slate-300 transition-all outline-none" placeholder="Search project..." />
                </div>
                <button className="text-slate-500 hover:text-slate-900 transition-colors">
                  <Bell className="w-5 h-5" />
                </button>
                <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 cursor-pointer hidden sm:block overflow-hidden" onClick={logout}>
                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                </div>
                <button className="md:hidden text-slate-500 hover:text-slate-900">
                  <Menu className="w-5 h-5" />
                </button>
              </>
            ) : (
              <Button onClick={login} variant="outline" size="sm" className="gap-2">
                <Github className="w-4 h-4" />
                Continue with GitHub
              </Button>
            )}
          </div>
        </div>
        
        {/* Bottom nav (tabs) */}
        {user && (
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar font-medium text-sm text-slate-500">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={cn(
                    "py-3 transition-colors whitespace-nowrap border-b-2 -mb-[2px]",
                    isActive
                      ? "text-black border-black"
                      : "border-transparent hover:text-black font-normal"
                  )}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </nav>
  );
}
