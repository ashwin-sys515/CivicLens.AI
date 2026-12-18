import React from 'react';
import { UserRole } from '../types';
import {
  Home,
  PlusCircle,
  Users,
  User,
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Sparkles,
  Globe,
  LogOut,
  Building2,
} from 'lucide-react';
import { useStore } from '../store/useStore';

interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
  badge?: string;
}

export const Sidebar: React.FC = () => {
  const {
    currentRole,
    currentTab,
    currentUser,
    setCurrentTab,
    handleToggleRole,
    handleOpenLanding: onOpenLanding,
    handleSignOut: onSignOut,
    handleOpenAdminLogin,
    handleOpenCitizenLogin,
  } = useStore();

  const citizenNav: SidebarNavItem[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'report', label: 'Report Issue', icon: PlusCircle, highlight: true },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'profile', label: 'My Profile', icon: User },
  ];

  const authorityNav: SidebarNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'issues', label: 'AI Priority Queue', icon: ClipboardList, badge: 'Critical' },
    { id: 'analytics', label: 'Hotspot & Analytics', icon: BarChart3 },
    { id: 'profile', label: 'Authority Profile', icon: User },
  ];

  const navItems = currentRole === 'citizen' ? citizenNav : authorityNav;

  return (
    <aside className="hidden md:flex flex-col justify-between w-64 lg:w-72 bg-white border-r border-slate-200/80 h-screen sticky top-0 px-4 py-6 z-30 select-none">
      {/* Top Section */}
      <div>
        {/* Brand Logo */}
        <div className="flex items-center justify-between px-2 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[14px] bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight text-slate-900">
                  CivicLens
                </span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 uppercase tracking-wider">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Urban Infrastructure Intelligence</p>
            </div>
          </div>
        </div>

        {/* Role & Credential Status Pill */}
        <div className="mb-6 p-3 rounded-[16px] bg-slate-50 border border-slate-200/70">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active View
            </span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                currentRole === 'authority'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {currentRole === 'authority' ? 'Admin / Authority' : 'Citizen'}
            </span>
          </div>
          <div className="flex items-center gap-2 mb-2.5">
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                currentRole === 'citizen' ? 'bg-emerald-500' : 'bg-blue-600'
              }`}
            />
            <span className="text-xs font-bold text-slate-900">
              {currentRole === 'citizen' ? 'Citizen Reporter Level' : 'Authority Command Level'}
            </span>
          </div>

          {currentRole === 'citizen' ? (
            <button
              type="button"
              onClick={() => handleOpenAdminLogin('authority')}
              title="Sign in with admin credentials to unlock the Authority Level"
              className="w-full py-2 px-2.5 rounded-[12px] bg-blue-50 hover:bg-blue-100 border border-blue-200/70 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Admin Panel Login</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenCitizenLogin('citizen')}
              title="Sign in with citizen credentials to unlock the Citizen Level"
              className="w-full py-2 px-2.5 rounded-[12px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/70 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Citizen Portal Login</span>
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-[14px] text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                    : item.highlight
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.highlight ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && !isActive && (
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Landing Page Link */}
        <div className="mt-6 pt-6 border-t border-slate-100 space-y-1">
          <button
            type="button"
            onClick={onOpenLanding}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-[14px] text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <Globe className="w-4 h-4 text-slate-400" />
            <span>Public Landing Page</span>
          </button>
        </div>
      </div>

      {/* Bottom User Profile Section */}
      <div className="pt-4 border-t border-slate-200/80">
        <div className="flex items-center justify-between p-2 rounded-[14px] bg-slate-50/70 hover:bg-slate-100/80 transition-colors group">
          <button
            type="button"
            onClick={() => setCurrentTab('profile')}
            className="flex items-center gap-3 min-w-0 text-left flex-1"
            title="View my profile"
          >
            <img
              src={
                currentUser.photo ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80'
              }
              alt={currentUser.name}
              className="w-9 h-9 rounded-full object-cover border border-white shadow-xs shrink-0 group-hover:ring-2 group-hover:ring-blue-500/30 transition-all"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-600 transition-colors">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-slate-500 truncate">{currentUser.email}</p>
            </div>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            className="w-8 h-8 rounded-full hover:bg-rose-50 flex items-center justify-center text-slate-400 hover:text-rose-600 transition-colors shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
