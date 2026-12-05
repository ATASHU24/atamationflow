import { useCallback, useState } from 'react';
import { Menu } from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { HowItWorksView } from './components/HowItWorksView';
import { MyWorkflowsView } from './components/MyWorkflowsView';
import { NewWorkflowView } from './components/NewWorkflowView';
import { SettingsView } from './components/SettingsView';
import { SIDEBAR_NAV_ITEMS, Sidebar } from './components/Sidebar';
import { TemplatesView } from './components/TemplatesView';
import { storageService } from './services/storageService';
import type {
  AutomationPlatform,
  SavedWorkflowRecord,
  SidebarSectionId,
  WorkflowTemplate,
} from './types/workflow';

export default function App() {
  // Default landing page is Dashboard
  const [activeSection, setActiveSection] =
    useState<SidebarSectionId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Shared draft state for Templates -> New Workflow and My Workflows / Dashboard -> Continue
  const [draftBrief, setDraftBrief] = useState<string>('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    null
  );
  const [templateLoadNonce, setTemplateLoadNonce] = useState<number>(0);

  const [loadedSavedRecord, setLoadedSavedRecord] =
    useState<SavedWorkflowRecord | null>(null);
  const [savedLoadNonce, setSavedLoadNonce] = useState<number>(0);

  const [platform, setPlatform] = useState<AutomationPlatform>('make');
  const [savedWorkflowCount, setSavedWorkflowCount] = useState<number>(
    () => storageService.getAllSavedWorkflows().length
  );

  const refreshSavedWorkflowCount = useCallback(() => {
    setSavedWorkflowCount(storageService.getAllSavedWorkflows().length);
  }, []);

  const currentNav =
    SIDEBAR_NAV_ITEMS.find((item) => item.id === activeSection) ??
    SIDEBAR_NAV_ITEMS[0];

  const handleUseTemplate = (template: WorkflowTemplate) => {
    setDraftBrief(template.brief);
    setSelectedTemplateId(template.id);
    setLoadedSavedRecord(null);
    setTemplateLoadNonce((prev) => prev + 1);
    setActiveSection('new-workflow');
  };

  const handleOpenSavedWorkflow = (record: SavedWorkflowRecord) => {
    setDraftBrief(record.brief);
    setPlatform(record.platform);
    setSelectedTemplateId(record.workflow.templateId ?? null);
    setLoadedSavedRecord(record);
    setSavedLoadNonce((prev) => prev + 1);
    setActiveSection('new-workflow');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        savedWorkflowCount={savedWorkflowCount}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Contextual Top Bar */}
        <header className="no-print sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-bold tracking-tight text-slate-900 lg:hidden whitespace-nowrap">
                ATAMATIONFLOW
              </span>
              <span className="text-slate-300 lg:hidden" aria-hidden="true">
                /
              </span>
              <span className="hidden text-slate-400 lg:inline whitespace-nowrap">
                Workspace
              </span>
              <span
                className="hidden text-slate-300 lg:inline"
                aria-hidden="true"
              >
                /
              </span>
              <span className="truncate font-semibold text-slate-900">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 whitespace-nowrap">
              <span
                className="h-2 w-2 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              Live AI Mode
            </span>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeSection === 'dashboard' ? (
            <DashboardView
              onNewWorkflow={() => setActiveSection('new-workflow')}
              onOpenTemplates={() => setActiveSection('templates')}
              onOpenMyWorkflows={() => setActiveSection('my-workflows')}
              onContinueSavedWorkflow={handleOpenSavedWorkflow}
              onUseTemplate={handleUseTemplate}
            />
          ) : activeSection === 'new-workflow' ? (
            <NewWorkflowView
              draftBrief={draftBrief}
              selectedTemplateId={selectedTemplateId}
              templateLoadNonce={templateLoadNonce}
              loadedSavedRecord={loadedSavedRecord}
              savedLoadNonce={savedLoadNonce}
              platform={platform}
              onDraftBriefChange={setDraftBrief}
              onSelectTemplateHint={setSelectedTemplateId}
              onPlatformChange={setPlatform}
              onSavedWorkflowsChanged={refreshSavedWorkflowCount}
              onOpenTemplates={() => setActiveSection('templates')}
              onOpenMyWorkflows={() => setActiveSection('my-workflows')}
            />
          ) : activeSection === 'my-workflows' ? (
            <MyWorkflowsView
              onOpenWorkflow={handleOpenSavedWorkflow}
              onSavedWorkflowsChanged={refreshSavedWorkflowCount}
              onGoToNewWorkflow={() => setActiveSection('new-workflow')}
              onGoToTemplates={() => setActiveSection('templates')}
            />
          ) : activeSection === 'templates' ? (
            <TemplatesView onUseTemplate={handleUseTemplate} />
          ) : activeSection === 'how-it-works' ? (
            <HowItWorksView
              onGoToNewWorkflow={() => setActiveSection('new-workflow')}
              onGoToTemplates={() => setActiveSection('templates')}
            />
          ) : (
            <SettingsView
              onSavedWorkflowsChanged={refreshSavedWorkflowCount}
            />
          )}
        </main>
      </div>
    </div>
  );
}
