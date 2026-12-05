import {
  BookOpen,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  PlusCircle,
  Settings,
  Workflow,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { SidebarSectionId } from '../types/workflow';

export interface NavItemConfig {
  id: SidebarSectionId;
  label: string;
  icon: LucideIcon;
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'new-workflow',
    label: 'New Workflow',
    icon: PlusCircle,
  },
  {
    id: 'my-workflows',
    label: 'My Workflows',
    icon: FolderKanban,
  },
  {
    id: 'templates',
    label: 'Templates',
    icon: LayoutGrid,
  },
  {
    id: 'how-it-works',
    label: 'How It Works',
    icon: BookOpen,
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
  },
];

interface SidebarProps {
  activeSection: SidebarSectionId;
  savedWorkflowCount: number;
  onSelectSection: (section: SidebarSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  savedWorkflowCount,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNavClick = (id: SidebarSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-xs">
            <Workflow className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
              ATAMATIONFLOW
            </div>
            <div className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
              Describe. Visualize. Automate.
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Primary Sidebar" className="flex-1 space-y-1 px-3 py-4">
        {SIDEBAR_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                  strokeWidth={2}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.id === 'my-workflows' && savedWorkflowCount > 0 && (
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isActive ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {savedWorkflowCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Release Footer Note */}
      <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500">
        <div className="flex items-center gap-1.5 font-medium text-emerald-700">
          <span
            className="h-2 w-2 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          Live AI Mode
        </div>
        <p className="mt-1 leading-relaxed text-slate-500">
          Powered by Gemini AI with starter blueprints, exports, and local browser storage.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Permanent Sidebar */}
      <aside className="no-print hidden w-[256px] shrink-0 border-r border-slate-200 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-[272px] max-w-[85vw] border-r border-slate-200 shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
