import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Download,
  X,
  Phone,
  MessageSquare,
  MapPin,
  Tag,
  Clock,
  MoreVertical,
  Edit2,
  Trash2,
  Calendar,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  Plus,
  ArrowRight,
  PhoneCall,
} from 'lucide-react';
import { Lead, PipelineStage, ALL_STAGES, UrgencyStatus } from '../types/lead';
import { useLeadContext } from '../context/LeadContext';
import {
  formatDueDateLabel,
  formatWhatsAppUrl,
  getWhatsAppLinkProps,
  STAGE_PROGRESSION,
} from '../utils/dateUtils';
import { exportLeadsToCSV } from '../utils/csvExport';
import { ScheduleCallModal } from './ScheduleCallModal';
import { ReturnToPipelineModal } from './ReturnToPipelineModal';
import { DashboardTableSkeleton, useInitialSkeleton } from './SkeletonLoaders';

interface DashboardViewProps {
  onEditLead: (lead: Lead) => void;
  onRequestDelete: (lead: Lead) => void;
  onOpenAddModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onEditLead,
  onRequestDelete,
  onOpenAddModal,
}) => {
  const { leads, isCloudConnected, allSources, allVenues, changeStage, advanceToNextStage, rescheduleLead } = useLeadContext();
  const showSkeleton = useInitialSkeleton(leads.length, isCloudConnected);

  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<PipelineStage | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [venueFilter, setVenueFilter] = useState<string>('all');
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyStatus | 'all'>('all');
  const [schedulingLead, setSchedulingLead] = useState<Lead | null>(null);
  const [returnLead, setReturnLead] = useState<Lead | null>(null);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    stageFilter !== 'all' ||
    sourceFilter !== 'all' ||
    venueFilter !== 'all' ||
    urgencyFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStageFilter('all');
    setSourceFilter('all');
    setVenueFilter('all');
    setUrgencyFilter('all');
  };

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return leads.filter((lead) => {
      // Search
      if (q) {
        const matchName = lead.name.toLowerCase().includes(q);
        const matchPhone = lead.phone.toLowerCase().includes(q);
        const matchVenue = lead.venue.toLowerCase().includes(q);
        const matchSource = lead.leadSource.toLowerCase().includes(q);
        const matchNote = lead.nextActionNote.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchVenue && !matchSource && !matchNote) {
          return false;
        }
      }

      // Stage
      if (stageFilter !== 'all' && lead.stage !== stageFilter) return false;
      // Source
      if (sourceFilter !== 'all' && lead.leadSource !== sourceFilter) return false;
      // Venue
      if (venueFilter !== 'all' && lead.venue !== venueFilter) return false;

      // Urgency
      if (urgencyFilter !== 'all') {
        const { status } = formatDueDateLabel(lead.actionDueDate);
        if (status !== urgencyFilter) return false;
      }

      return true;
    });
  }, [leads, searchQuery, stageFilter, sourceFilter, venueFilter, urgencyFilter]);

  const handleExportCSV = () => {
    exportLeadsToCSV(filteredLeads, `leadflow_export_${Date.now()}.csv`);
  };

  const getStageColorBadge = (stage: PipelineStage) => {
    switch (stage) {
      case 'Completed':
        return 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
      case 'Inquired':
        return 'bg-blue-500/12 text-blue-700 dark:text-blue-400 border-blue-500/25';
      case 'Trial':
        return 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-400 border-cyan-500/25';
      case 'First Follow-up':
        return 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-400 border-indigo-500/25';
      case 'Second Follow-up':
        return 'bg-purple-500/12 text-purple-700 dark:text-purple-400 border-purple-500/25';
      case 'Second Trial':
        return 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25';
      case 'Third Follow-up':
        return 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25';
      case 'Fourth Follow-up':
        return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
      case 'Fifth Follow-up':
        return 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25';
      case 'Sixth Follow-up':
        return 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25';
      case 'Call on Custom Date':
        return 'bg-purple-500/14 text-purple-700 dark:text-purple-300 border-purple-500/30';
      case 'Converted':
        return 'bg-emerald-500/16 text-emerald-700 dark:text-emerald-400 border-emerald-500/35';
      case 'Redundant':
        return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
    }
  };

  const getInitials = (name: string) => {
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-4">
      
      {/* Top Filter & Search Bar */}
      <div className="glass-panel border rounded-3xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, phone, venue, source, or action notes..."
              className="w-full pl-10 pr-9 py-2 glass-well border focus:border-blue-400 focus:ring-1 focus:ring-blue-500 rounded-full text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2 text-slate-400 hover:text-slate-800 dark:hover:text-white motion-press cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Export CSV quick action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleExportCSV}
              disabled={filteredLeads.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 glass-pill-btn border rounded-full motion-interactive disabled:opacity-40 cursor-pointer"
              title="Download filtered leads as CSV"
            >
              <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Export CSV ({filteredLeads.length})</span>
            </button>
          </div>

        </div>

        {/* Filter Dropdowns Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-900/[0.06] dark:border-white/[0.06]">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mr-1">
            <Filter className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Filters:</span>
          </div>

          {/* Stage Dropdown */}
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as PipelineStage | 'all')}
            className="px-3 py-1.5 glass-well border rounded-full text-xs text-slate-800 dark:text-slate-200 cursor-pointer focus:border-blue-400"
          >
            <option value="all" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">All Stages ({leads.length})</option>
            {ALL_STAGES.map((s) => (
              <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                {s} ({leads.filter((l) => l.stage === s).length})
              </option>
            ))}
          </select>

          {/* Source Dropdown */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-1.5 glass-well border rounded-full text-xs text-slate-800 dark:text-slate-200 cursor-pointer focus:border-blue-400"
          >
            <option value="all" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">All Sources</option>
            {allSources.map((s) => (
              <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                {s}
              </option>
            ))}
          </select>

          {/* Venue Dropdown */}
          <select
            value={venueFilter}
            onChange={(e) => setVenueFilter(e.target.value)}
            className="px-3 py-1.5 glass-well border rounded-full text-xs text-slate-800 dark:text-slate-200 cursor-pointer focus:border-blue-400"
          >
            <option value="all" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">All Venues</option>
            {allVenues.map((v) => (
              <option key={v} value={v} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                {v}
              </option>
            ))}
          </select>

          {/* Urgency Filter Dropdown */}
          <select
            value={urgencyFilter}
            onChange={(e) => setUrgencyFilter(e.target.value as UrgencyStatus | 'all')}
            className="px-3 py-1.5 glass-well border rounded-full text-xs text-slate-800 dark:text-slate-200 cursor-pointer focus:border-blue-400"
          >
            <option value="all" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">All Deadlines</option>
            <option value="overdue" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">Overdue Deadlines</option>
            <option value="today" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">Due Today</option>
            <option value="upcoming" className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">Upcoming</option>
          </select>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 rounded-full motion-interactive cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}

          <div className="ml-auto text-xs text-slate-500 dark:text-slate-400 font-mono">
            Showing <span className="font-bold text-slate-900 dark:text-white">{filteredLeads.length}</span> of {leads.length} leads
          </div>
        </div>
      </div>

      {/* Main Scannable Data Table */}
      <div className="glass-panel border rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            
            {/* Table Header */}
            <thead>
              <tr className="glass-well border-b border-slate-900/[0.06] dark:border-white/[0.07] text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] font-semibold">
                <th className="py-3.5 px-4">Lead Name</th>
                <th className="py-3.5 px-4">Phone / WhatsApp</th>
                <th className="py-3.5 px-4">Venue</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Current Stage</th>
                <th className="py-3.5 px-4">Next Action Deadline</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-900/[0.05] dark:divide-white/[0.05]">
              {showSkeleton ? (
                <DashboardTableSkeleton rows={5} />
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-500 dark:text-slate-400">
                    <div className="w-12 h-12 rounded-2xl bg-blue-500/15 border border-blue-400/30 glass-bevel flex items-center justify-center text-blue-600 dark:text-blue-300 mx-auto mb-3">
                      <Plus className="w-6 h-6" />
                    </div>
                    <p className="text-base font-bold text-slate-900 dark:text-white">Your Pipeline is Clean & Ready</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                      All sample data has been removed. You can now start adding your own client leads.
                    </p>
                    <button
                      onClick={onOpenAddModal}
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-white/30 text-white rounded-full text-xs font-semibold glass-bevel shadow-lg shadow-blue-500/20 motion-interactive cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create First Lead</span>
                    </button>
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    <AlertCircle className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-2 opacity-60" />
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-300">No leads match your criteria</p>
                    <p className="text-xs text-slate-500 mt-1">Try clearing filters or search for another term.</p>
                    {hasActiveFilters && (
                      <button
                        onClick={clearFilters}
                        className="mt-3 px-4 py-1.5 bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25 rounded-full text-xs font-semibold hover:bg-blue-500/25 glass-bevel motion-interactive cursor-pointer"
                      >
                        Reset All Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const urgency = formatDueDateLabel(lead.actionDueDate);
                  const waUrl = formatWhatsAppUrl(lead.phone, lead.name, lead.venue);

                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.035] motion-row group"
                    >
                      {/* Name & Avatar */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-blue-500/20 to-indigo-500/20 dark:from-blue-500/30 dark:to-indigo-600/30 border border-blue-400/30 flex items-center justify-center font-bold text-xs text-blue-700 dark:text-blue-200 shrink-0">
                            {getInitials(lead.name)}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block text-sm">
                              {lead.name}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Phone & WhatsApp Link */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <a
                            href={`tel:${lead.phone.replace(/\s+/g, '')}`}
                            className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-mono motion-interactive flex items-center gap-1"
                            title="Direct Phone Call"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{lead.phone}</span>
                          </a>
                          
                          {/* WhatsApp Business Direct (Android Native Intent & iOS SMB Scheme Ready) */}
                          <a
                            href={waUrl}
                            {...getWhatsAppLinkProps()}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/22 border border-emerald-500/25 motion-interactive ml-1 cursor-pointer"
                            title="Open in WhatsApp Business"
                          >
                            <MessageSquare className="w-3 h-3 fill-current" />
                            <span className="text-[10px] font-semibold">WA Business</span>
                          </a>
                        </div>
                      </td>

                      {/* Venue */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/[0.04] dark:bg-white/[0.04] text-slate-700 dark:text-slate-300 text-xs">
                          <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span className="truncate max-w-[150px]">{lead.venue}</span>
                        </span>
                      </td>

                      {/* Source */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium">
                          <Tag className="w-3 h-3" />
                          <span>{lead.leadSource}</span>
                        </span>
                      </td>

                      {/* Stage (with inline stage switcher and workflow advance controls) */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={lead.stage}
                            onChange={(e) => {
                              const newStage = e.target.value as PipelineStage;
                              if (newStage === 'Call on Custom Date') {
                                setSchedulingLead(lead);
                              } else {
                                changeStage(lead.id, newStage);
                              }
                            }}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold border motion-interactive cursor-pointer ${getStageColorBadge(
                              lead.stage
                            )}`}
                          >
                            {ALL_STAGES.map((s) => (
                              <option key={s} value={s} className="bg-white text-slate-900 dark:bg-[#0f1b35] dark:text-white">
                                {s}
                              </option>
                            ))}
                          </select>

                          {lead.stage === 'Call on Custom Date' ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setReturnLead(lead)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/15 hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-500/25 text-[11px] font-semibold motion-interactive cursor-pointer"
                                title="Call finished: Return client to pipeline"
                              >
                                <ArrowRight className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                <span>Add to Pipeline</span>
                              </button>
                              <button
                                onClick={() => setSchedulingLead(lead)}
                                className="p-1.5 rounded-full bg-violet-500/12 text-violet-700 dark:text-violet-300 hover:bg-violet-500/22 border border-violet-500/25 motion-press cursor-pointer"
                                title="Reschedule Custom Call Date"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                              </button>
                              {urgency.status === 'overdue' && (
                                <button
                                  onClick={() => rescheduleLead(lead.id, 1)}
                                  className="px-2 py-1 rounded-full bg-rose-500/12 text-rose-700 dark:text-rose-300 hover:bg-rose-500/22 border border-rose-500/25 text-[10px] font-mono motion-interactive cursor-pointer"
                                  title="Missed call: Push to next day (+1d)"
                                >
                                  +1d Missed
                                </button>
                              )}
                            </div>
                          ) : (lead.outreachStep === 4 ||
                               lead.stage === 'Second Follow-up' ||
                               lead.stage === 'Fourth Follow-up' ||
                               lead.stage === 'Sixth Follow-up') ? (
                            <button
                              onClick={() => changeStage(lead.id, 'Redundant')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/25 text-[11px] font-semibold motion-interactive cursor-pointer"
                              title="Manually transition lead to Redundant stage."
                            >
                              <span>Mark Redundant</span>
                            </button>
                          ) : (
                            STAGE_PROGRESSION[lead.stage]?.nextStage && (
                              <button
                                onClick={() => advanceToNextStage(lead.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-500/12 hover:bg-blue-500/22 text-blue-700 dark:text-blue-300 border border-blue-500/20 text-[11px] font-semibold motion-interactive cursor-pointer"
                                title={`Advance to ${STAGE_PROGRESSION[lead.stage].nextStage} (${STAGE_PROGRESSION[lead.stage].intervalText})`}
                              >
                                <span>Advance ➔</span>
                              </button>
                            )
                          )}
                        </div>
                      </td>

                      {/* Next Action & Urgency Badge */}
                      <td className="py-3.5 px-4">
                        <div className="max-w-xs space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider font-mono border ${
                                urgency.status === 'overdue'
                                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-400 border-rose-500/25'
                                  : urgency.status === 'today'
                                  ? 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25 animate-pulse'
                                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20'
                              }`}
                            >
                              {urgency.text}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">{urgency.subtext}</span>
                          </div>
                          <p className="text-[11px] text-slate-700 dark:text-slate-300 truncate" title={lead.nextActionNote}>
                            {lead.nextActionNote}
                          </p>
                        </div>
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => onEditLead(lead)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-500/10 rounded-full motion-press cursor-pointer"
                            title="Edit Lead Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onRequestDelete(lead)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-full motion-press cursor-pointer"
                            title="Delete Lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Schedule Custom Call Modal */}
      <ScheduleCallModal
        isOpen={!!schedulingLead}
        onClose={() => setSchedulingLead(null)}
        lead={schedulingLead}
        onConfirm={async (customDate, customNote) => {
          if (schedulingLead) {
            await changeStage(schedulingLead.id, 'Call on Custom Date', {
              actionDueDate: customDate,
              nextActionNote: customNote,
            });
          }
        }}
      />

      {/* Return to Pipeline Modal for Call on Custom Date leads */}
      <ReturnToPipelineModal
        isOpen={!!returnLead}
        onClose={() => setReturnLead(null)}
        lead={returnLead}
        onConfirm={async (targetStage, callOutcomeNote) => {
          if (returnLead) {
            await changeStage(returnLead.id, targetStage, {
              nextActionNote: callOutcomeNote,
            });
          }
        }}
      />
    </div>
  );
};
