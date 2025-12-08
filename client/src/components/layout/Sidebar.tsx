import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Settings,
  Activity,
  GitCompare,
  LogOut,
  Database,
  ArrowLeftRight,
  FlaskConical,
  Heart,
  Users
} from 'lucide-react';

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps = {}) {
  const [location] = useLocation();

  const navigation = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Transactions', href: '/transactions', icon: ArrowLeftRight },
    { name: 'Live Logs', href: '/logs', icon: Activity },
    { name: 'Field Mapping', href: '/mapping', icon: GitCompare },
    { name: 'Configuration', href: '/config', icon: Settings },
  ];

  const testPages = [
    { name: 'Givebutter Test', href: '/test/givebutter', icon: Heart },
    { name: 'eTapestry Test', href: '/test/etapestry', icon: Users },
  ];

  const handleClick = () => {
    if (onNavigate) onNavigate();
  };

  return (
    <div className="flex flex-col h-full w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="p-6">
        <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <div className="p-1.5 bg-sidebar-primary rounded-md">
            <Database className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <span>Bridge<span className="text-sidebar-muted-foreground font-normal">Sync</span></span>
        </div>
        <div className="mt-2 text-xs text-sidebar-muted-foreground">
          Givebutter ↔ eTapestry
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href} onClick={handleClick}>
              <div
                className={cn(
                  'flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )}
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </div>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-sidebar-muted-foreground uppercase tracking-wider">
            <FlaskConical className="w-3 h-3" />
            Test Pages
          </div>
          {testPages.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.name} href={item.href} onClick={handleClick}>
                <div
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer',
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground cursor-pointer">
          <LogOut className="w-4 h-4" />
          <span>Disconnect</span>
        </div>
      </div>
    </div>
  );
}
