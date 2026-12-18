import React, { useState } from 'react';
import { Issue, User, IssuePriority, IssueStatus } from '../types';
import { MetricCard } from '../components/MetricCard';
import { StatusChip } from '../components/StatusChip';
import { InteractiveMap } from '../components/InteractiveMap';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  TrendingUp,
  Filter,
  UserCheck,
  Search,
  Sparkles,
  Layers,
  Wrench,
  ChevronRight,
  Flame,
  BarChart2,
  PieChart,
} from 'lucide-react';
import { useStore } from '../store/useStore';

interface AuthorityDashboardPageProps {
  subView?: 'dashboard' | 'issues' | 'analytics';
}

export const AuthorityDashboardPage: React.FC<AuthorityDashboardPageProps> = ({
  subView = 'dashboard',
}) => {
  const {
    currentUser,
    issues,
    isFirestoreConnected,
    handleSelectIssue,
    handleQuickAssign,
    setResolvingIssue,
  } = useStore();

  const [filterWard, setFilterWard] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchTable, setSearchTable] = useState('');
  const [selectedAssignSquad, setSelectedAssignSquad] = useState<{ [key: string]: string }>({});

  // Calculate high-level metrics
  const activeIssuesCount = issues.filter(
    (i) => i.status === 'Reported' || i.status === 'In Progress' || i.status === 'Awaiting Verification'
  ).length;

  const criticalIssuesCount = issues.filter(
    (i) => i.priority === 'Critical' && i.status !== 'Resolved' && i.status !== 'Verified'
  ).length;

  // Sort: Critical first, then High, then severity desc
  const priorityRank: Record<IssuePriority, number> = {
    Critical: 4,
    High: 3,
    Medium: 2,
    Low: 1,
  };

  const sortedIssues = [...issues].sort((a, b) => {
    const pDiff = (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
    if (pDiff !== 0) return pDiff;
    return b.severity - a.severity;
  });

  const tableIssues = sortedIssues.filter((issue) => {
    if (filterWard !== 'All' && !issue.ward.includes(filterWard)) return false;
    if (filterPriority !== 'All' && issue.priority !== filterPriority) return false;
    if (filterStatus !== 'All' && issue.status !== filterStatus) return false;
    if (searchTable.trim()) {
      const q = searchTable.toLowerCase();
      return (
        issue.title.toLowerCase().includes(q) ||
        issue.category.toLowerCase().includes(q) ||
        issue.address.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Category distribution data for charts
  const categoryCounts = issues.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Monthly trends (mock metrics for visualization)
  const monthlyTrends = [
    { month: 'Apr', reported: 180, resolved: 140 },
    { month: 'May', reported: 240, resolved: 210 },
    { month: 'Jun', reported: 320, resolved: 290 },
    { month: 'Jul', reported: 290, resolved: 275 },
    { month: 'Aug', reported: 410, resolved: 380 },
    { month: 'Sep', reported: 360, resolved: 330 },
  ];

  const handleSquadAssign = (issueId: string, squad: string) => {
    setSelectedAssignSquad((prev) => ({ ...prev, [issueId]: squad }));
    handleQuickAssign(issueId, squad);
  };

  return (
    <div className="space-y-8 pb-12 font-sans">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Authority Operations Center
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Works Command
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Metropolitan Infrastructure Monitoring • Automated dispatch &amp; verification ledger
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="p-2 px-3 bg-white rounded-[14px] border border-slate-200 shadow-xs flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isFirestoreConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="font-semibold text-slate-700">
              {isFirestoreConnected ? 'GIS Sync: Active' : 'Cached Demo Data: Offline'}
            </span>
          </div>
        </div>
      </div>

      {/* TOP METRICS (Four Cards) */}
      {(subView === 'dashboard' || subView === 'analytics') && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <MetricCard
            icon={<Layers className="w-5 h-5" />}
            number={activeIssuesCount}
            subtitle="Active Infrastructure Issues"
            trend={{ value: '-8% this week', isPositive: true }}
            highlightColor="blue"
          />
          <MetricCard
            icon={<AlertTriangle className="w-5 h-5" />}
            number={criticalIssuesCount}
            subtitle="Critical Priority Queued"
            trend={{ value: 'Requires Action', isPositive: false }}
            highlightColor="rose"
          />
          <MetricCard
            icon={<Clock className="w-5 h-5" />}
            number="4.2 hrs"
            subtitle="Avg. Resolution Time"
            trend={{ value: '38m faster than target', isPositive: true }}
            highlightColor="amber"
          />
          <MetricCard
            icon={<CheckCircle2 className="w-5 h-5" />}
            number="92.4%"
            subtitle="Citizen Satisfaction"
            trend={{ value: '+4.1% MoM', isPositive: true }}
            highlightColor="emerald"
          />
        </div>
      )}

      {/* AI PRIORITY QUEUE (Table with critical items first) */}
      {(subView === 'dashboard' || subView === 'issues') && (
        <section className="bg-white rounded-[24px] p-5 sm:p-6 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  AI Priority Queue
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  Critical First
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Machine-ranked queue prioritizing high traffic corridors, depth, and safety risk.
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Filter queue..."
                  value={searchTable}
                  onChange={(e) => setSearchTable(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs focus:outline-none"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              </div>

              <select
                value={filterWard}
                onChange={(e) => setFilterWard(e.target.value)}
                className="px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="All">All Wards</option>
                <option value="Ward 4">Ward 4 (Downtown)</option>
                <option value="Ward 7">Ward 7 (Midtown)</option>
                <option value="Ward 12">Ward 12 (Northside)</option>
                <option value="Ward 9">Ward 9 (South Metro)</option>
                <option value="Ward 3">Ward 3 (West Hills)</option>
              </select>

              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className="px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="All">All Priorities</option>
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 rounded-[12px] bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Reported">Reported (Needs Action)</option>
                <option value="In Progress">In Progress (Squad Dispatched)</option>
                <option value="Awaiting Verification">Awaiting Citizen Verification</option>
                <option value="Resolved">Resolved</option>
                <option value="Verified">Verified &amp; Closed</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[10px] tracking-wider rounded-[14px]">
                <tr>
                  <th className="py-3 px-3 rounded-l-[12px]">Defect Image</th>
                  <th className="py-3 px-3">Category &amp; Title</th>
                  <th className="py-3 px-3">Ward</th>
                  <th className="py-3 px-3">Severity</th>
                  <th className="py-3 px-3">Reports</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right rounded-r-[12px]">Action / Assign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableIssues.map((issue) => (
                  <tr
                    key={issue.id}
                    onClick={() => handleSelectIssue(issue)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    {/* Image */}
                    <td className="py-3 px-3">
                      <div className="w-14 h-11 rounded-[10px] overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                        <img
                          src={issue.image}
                          alt={issue.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </td>

                    {/* Category & Title */}
                    <td className="py-3 px-3 max-w-xs">
                      <span className="font-bold text-slate-900 block truncate hover:text-blue-600">
                        {issue.title}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate block">
                        {issue.category} • {issue.address}
                      </span>
                    </td>

                    {/* Ward */}
                    <td className="py-3 px-3 font-medium text-slate-700 whitespace-nowrap">
                      {issue.ward.split(' ')[0]} {issue.ward.split(' ')[1] || ''}
                    </td>

                    {/* Severity */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              issue.severity >= 85
                                ? 'bg-rose-500'
                                : issue.severity >= 70
                                ? 'bg-bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${issue.severity}%` }}
                          />
                        </div>
                        <span className="font-bold text-slate-800">{issue.severity}</span>
                      </div>
                    </td>

                    {/* Reports / Merged */}
                    <td className="py-3 px-3 font-semibold text-slate-700 whitespace-nowrap">
                      {issue.duplicateCount > 1 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                          {issue.duplicateCount} merged
                        </span>
                      ) : (
                        <span>1</span>
                      )}
                    </td>

                    {/* Priority */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusChip priority={issue.priority} size="sm" />
                    </td>

                    {/* Status */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusChip status={issue.status} size="sm" />
                    </td>

                    {/* Action / Solve */}
                    <td
                      className="py-3 px-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        {issue.status === 'Reported' && (
                          <>
                            <select
                              value={issue.assignedTo || selectedAssignSquad[issue.id] || ''}
                              onChange={(e) => handleSquadAssign(issue.id, e.target.value)}
                              className="px-2.5 py-1.5 rounded-[10px] bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none"
                            >
                              <option value="">Dispatch Squad...</option>
                              <option value="Rapid Asphalt Team 3">Rapid Asphalt Team 3</option>
                              <option value="Sanitation Div B">Sanitation Div B</option>
                              <option value="Drainage Response Squad">Drainage Response Squad</option>
                              <option value="Electrical Grid Unit 1">Electrical Grid Unit 1</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => setResolvingIssue(issue)}
                              title="Directly solve problem and submit proof"
                              className="px-3 py-1.5 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>Solve</span>
                            </button>
                          </>
                        )}

                        {issue.status === 'In Progress' && (
                          <>
                            {issue.assignedTo && (
                              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-[8px] max-w-[120px] truncate">
                                {issue.assignedTo}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setResolvingIssue(issue)}
                              title="Upload proof of repair and submit resolution"
                              className="px-3 py-1.5 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>Log Fix &amp; Solve</span>
                            </button>
                          </>
                        )}

                        {issue.status === 'Awaiting Verification' && (
                          <>
                            <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-1 rounded-[8px]">
                              Awaiting Citizen Votes
                            </span>
                            <button
                              type="button"
                              onClick={() => setResolvingIssue(issue)}
                              className="px-2.5 py-1.5 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                            >
                              <span>Edit Proof</span>
                            </button>
                          </>
                        )}

                        {(issue.status === 'Resolved' || issue.status === 'Verified') && (
                          <>
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-[8px]">
                              {issue.status === 'Verified' ? 'Citizen Verified ✓' : 'Resolved ✓'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSelectIssue(issue)}
                              className="px-2.5 py-1.5 rounded-[10px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition-colors"
                            >
                              <span>View Proof</span>
                            </button>
                          </>
                        )}

                        {issue.status === 'Reopened' && (
                          <button
                              type="button"
                              onClick={() => setResolvingIssue(issue)}
                              className="px-3 py-1.5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                              <span>Re-dispatch &amp; Solve</span>
                            </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* HOTSPOT HEATMAP SECTION */}
      {(subView === 'dashboard' || subView === 'analytics') && (
        <section className="bg-white rounded-[24px] p-5 sm:p-6 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-rose-500" />
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  Hotspot Heatmap (GIS Intensity)
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Predictive incident clustering showing density zones requiring preventive maintenance.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              Live GIS Overlay
            </span>
          </div>

          <div className="rounded-[20px] overflow-hidden border border-slate-200">
            <InteractiveMap
              issues={issues}
              showHeatmap
              onSelectIssue={handleSelectIssue}
              height="h-[420px]"
            />
          </div>
        </section>
      )}

      {/* TREND GRAPHS (Charts) */}
      {(subView === 'dashboard' || subView === 'analytics') && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Reports & Resolutions */}
          <div className="lg:col-span-2 bg-white rounded-[24px] p-5 sm:p-6 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-blue-600" />
                    <span>Monthly Intake vs. Resolution Rate</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Comparison of incoming citizen complaints against verified work completions
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-blue-600">
                    <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Reported
                  </span>
                  <span className="flex items-center gap-1.5 text-emerald-600">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Resolved
                  </span>
                </div>
              </div>

              {/* Bar Chart Visualizer */}
              <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-100 px-2">
                {monthlyTrends.map((t) => (
                  <div key={t.month} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-1.5 h-36">
                      <div
                        className="w-4 sm:w-6 bg-blue-600 rounded-t-[6px] transition-all hover:opacity-80"
                        style={{ height: `${(t.reported / 450) * 100}%` }}
                        title={`Reported: ${t.reported}`}
                      />
                      <div
                        className="w-4 sm:w-6 bg-emerald-500 rounded-t-[6px] transition-all hover:opacity-80"
                        style={{ height: `${(t.resolved / 450) * 100}%` }}
                        title={`Resolved: ${t.resolved}`}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 mt-2">{t.month}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>92.6% 30-Day Closure Velocity</span>
              <span className="text-emerald-600 font-bold">+12% faster than 2025</span>
            </div>
          </div>

          {/* Category Distribution Breakdown */}
          <div className="bg-white rounded-[24px] p-5 sm:p-6 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-indigo-600" />
                  <span>Category Distribution</span>
                </h3>
              </div>

              <div className="space-y-3">
                {Object.entries(categoryCounts).map(([cat, count]) => {
                  const pct = Math.round((count / issues.length) * 100);
                  return (
                    <div key={cat} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">{cat}</span>
                        <span className="font-bold text-slate-600">{pct}% ({count})</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 text-xs text-slate-400">
              Road &amp; Potholes comprise 42% of urgent municipal dispatches.
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
