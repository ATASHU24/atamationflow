import {
  Bell,
  CheckCircle2,
  Clock,
  Filter,
  GitBranch,
  Play,
  Shuffle,
  Timer,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { WorkflowNodeType } from '../types/workflow';

export interface NodeTypeVisualSpec {
  label: string;
  icon: LucideIcon;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  iconBg: string;
  iconColor: string;
  accentTopBar: string;
  selectedRing: string;
}

export const NODE_TYPE_SPECS: Record<WorkflowNodeType, NodeTypeVisualSpec> = {
  trigger: {
    label: 'Trigger',
    icon: Zap,
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-700',
    badgeBorder: 'border-blue-200',
    iconBg: 'bg-blue-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-blue-600',
    selectedRing: 'ring-blue-500/30 border-blue-500',
  },
  schedule: {
    label: 'Schedule Trigger',
    icon: Clock,
    badgeBg: 'bg-indigo-50',
    badgeText: 'text-indigo-700',
    badgeBorder: 'border-indigo-200',
    iconBg: 'bg-indigo-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-indigo-600',
    selectedRing: 'ring-indigo-500/30 border-indigo-500',
  },
  action: {
    label: 'Action',
    icon: Play,
    badgeBg: 'bg-sky-50',
    badgeText: 'text-sky-700',
    badgeBorder: 'border-sky-200',
    iconBg: 'bg-sky-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-sky-500',
    selectedRing: 'ring-sky-500/30 border-sky-500',
  },
  condition: {
    label: 'Condition',
    icon: GitBranch,
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-700',
    badgeBorder: 'border-purple-200',
    iconBg: 'bg-purple-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-purple-600',
    selectedRing: 'ring-purple-500/30 border-purple-500',
  },
  filter: {
    label: 'Filter',
    icon: Filter,
    badgeBg: 'bg-fuchsia-50',
    badgeText: 'text-fuchsia-700',
    badgeBorder: 'border-fuchsia-200',
    iconBg: 'bg-fuchsia-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-fuchsia-500',
    selectedRing: 'ring-fuchsia-500/30 border-fuchsia-500',
  },
  delay: {
    label: 'Delay',
    icon: Timer,
    badgeBg: 'bg-amber-50',
    badgeText: 'text-amber-700',
    badgeBorder: 'border-amber-200',
    iconBg: 'bg-amber-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-amber-500',
    selectedRing: 'ring-amber-500/30 border-amber-500',
  },
  transform: {
    label: 'Transform',
    icon: Shuffle,
    badgeBg: 'bg-teal-50',
    badgeText: 'text-teal-700',
    badgeBorder: 'border-teal-200',
    iconBg: 'bg-teal-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-teal-600',
    selectedRing: 'ring-teal-500/30 border-teal-500',
  },
  notification: {
    label: 'Notification',
    icon: Bell,
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-700',
    badgeBorder: 'border-emerald-200',
    iconBg: 'bg-emerald-600',
    iconColor: 'text-white',
    accentTopBar: 'bg-emerald-600',
    selectedRing: 'ring-emerald-500/30 border-emerald-500',
  },
  output: {
    label: 'Final Output',
    icon: CheckCircle2,
    badgeBg: 'bg-slate-100',
    badgeText: 'text-slate-700',
    badgeBorder: 'border-slate-300',
    iconBg: 'bg-slate-800',
    iconColor: 'text-white',
    accentTopBar: 'bg-slate-700',
    selectedRing: 'ring-slate-500/30 border-slate-600',
  },
};
