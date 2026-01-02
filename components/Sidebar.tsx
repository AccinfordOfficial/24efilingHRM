import React from 'react';
import {
  LayoutDashboard,
  Users,
  Calendar,
  DollarSign,
  Briefcase,
  Clock,
  Rocket,
  Newspaper,
  FileText,
  Monitor,
  BarChart3,
  ClipboardCheck,
  Bell,
  Settings,
  UserCircle,
  FileInput, // For Surveys
  X,
  Sparkles,
  Building2
} from 'lucide-react';
import type { ViewType, UserRole } from '../types';

interface SidebarProps {
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  notificationCount: number;
  role: UserRole;
}

type MenuItem = {
  name: ViewType;
  icon: React.ElementType;
  badge?: boolean;
};

type MenuGroup = {
  title: string;
  items: MenuItem[];
};

const adminGroups: MenuGroup[] = [
  {
    title: "Overview",
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'Reports', icon: BarChart3 },
      { name: 'Notifications', icon: Bell, badge: true },
    ]
  },
  {
    title: "People & HR",
    items: [
      { name: 'Employee Management', icon: Users },
      { name: 'Recruitment', icon: Briefcase },
      { name: 'Agenda / Onboarding', icon: Rocket },
      { name: 'Time Tracking', icon: Clock },
      { name: 'Leave Management', icon: Calendar },
      { name: 'Performance Management', icon: Sparkles },
    ]
  },
  {
    title: "Organization",
    items: [
      { name: 'Payment Management', icon: DollarSign },
      { name: 'Assets', icon: Monitor }, // Mapped from 'Asset Management' later if needed, but the strings must match ViewType
      { name: 'Documents Center', icon: FileText },
      { name: 'Company News', icon: Newspaper },
      { name: 'Surveys', icon: FileInput },
    ]
  },
  {
    title: "System",
    items: [
      { name: 'Settings', icon: Settings },
      { name: 'My Profile', icon: UserCircle },
    ]
  }
];

// We need to match the exact ViewType strings. 
// "Assets" is not in the original Admin list in legacy code, it was "Asset Management". 
// Let's ensure we use the strings that matched the switch statements in AdminPortal.tsx.

const adminGroupsCorrected: MenuGroup[] = [
  {
    title: "Overview",
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'Reports', icon: BarChart3 },
      { name: 'Notifications', icon: Bell, badge: true },
    ]
  },
  {
    title: "People & HR",
    items: [
      { name: 'Employee Management', icon: Users },
      { name: 'Recruitment', icon: Briefcase },
      { name: 'Agenda / Onboarding', icon: Rocket },
      { name: 'Time Tracking', icon: Clock },
      { name: 'Leave Management', icon: Calendar },
      { name: 'Performance Management', icon: Sparkles },
    ]
  },
  {
    title: "Organization",
    items: [
      { name: 'Payment Management', icon: DollarSign },
      { name: 'Asset Management', icon: Monitor },
      { name: 'Documents Center', icon: FileText },
      { name: 'Company News', icon: Newspaper },
      { name: 'Surveys', icon: FileInput },
    ]
  },
  {
    title: "System",
    items: [
      { name: 'Settings', icon: Settings },
      { name: 'My Profile', icon: UserCircle },
    ]
  }
];

const employeeGroups: MenuGroup[] = [
  {
    title: "Main",
    items: [
      { name: 'My Dashboard', icon: LayoutDashboard },
      { name: 'Notifications', icon: Bell, badge: true },
    ]
  },
  {
    title: "Work & Performance",
    items: [
      { name: 'My Tasks / Agenda', icon: ClipboardCheck },
      { name: 'My Timesheets', icon: Clock },
      { name: 'My Performance', icon: Sparkles },
      { name: 'My Leave Requests', icon: Calendar },
    ]
  },
  {
    title: "Resources",
    items: [
      { name: 'My Documents', icon: FileText },
      { name: 'My Assets', icon: Monitor },
      { name: 'Employee Company News', icon: Newspaper },
      { name: 'Payment Management', icon: DollarSign },
    ]
  },
  {
    title: "Account",
    items: [
      { name: 'My Profile', icon: UserCircle },
    ]
  }
];

export const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, sidebarOpen, setSidebarOpen, notificationCount, role }) => {
  const isAdmin = role === 'Admin' || role === 'HR Admin';
  const groups = isAdmin ? adminGroupsCorrected : employeeGroups;

  // Normalization for active view check (Dashboard vs My Dashboard) - though ViewTypes are distinct usually
  const isActive = (itemName: ViewType) => {
    // Direct string match usually works as ViewType includes both specific strings
    return activeView === itemName;
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-20 bg-gray-900/50 backdrop-blur-sm transition-opacity lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}
        onClick={() => setSidebarOpen(false)}
      />

      <div className={`fixed inset-y-0 left-0 z-30 w-72 bg-slate-900 text-white shadow-2xl transform transition-all duration-300 ease-in-out lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>

        {/* Logo Section */}
        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-800/50 bg-slate-950">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Company Logo" className="h-12 w-auto object-contain" />
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-8 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          {groups.map((group, groupIndex) => (
            <div key={group.title}>
              <h3 className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {group.title}
              </h3>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(item.name);
                  return (
                    <button
                      key={item.name}
                      onClick={() => { setActiveView(item.name); setSidebarOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 group relative overflow-hidden ${active
                        ? 'bg-primary-600 text-white shadow-lg shadow-primary-900/30'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:pl-4'
                        }`}
                    >
                      {/* Active indicator bar for non-active items on hover? No, simpler is better. */}

                      <div className="flex items-center gap-3 relative z-10">
                        <item.icon className={`h-5 w-5 transition-colors ${active ? 'text-white' : 'text-slate-500 group-hover:text-white'}`} />
                        <span className="truncate">{item.name}</span>
                      </div>

                      {item.badge && notificationCount > 0 && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-slate-900">
                          {notificationCount > 9 ? '9+' : notificationCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User / Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-400">
              {role.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">Logged in as</p>
              <p className="text-xs text-slate-500 truncate">{role}</p>
            </div>
          </div>
        </div>

      </div>
    </>
  );
};