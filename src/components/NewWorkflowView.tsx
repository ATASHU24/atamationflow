import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardCopy,
  Copy,
  FileDown,
  FileText,
  GitBranch,
  ImageDown,
  Info,
  LayoutGrid,
  Loader2,
  Play,
  Printer,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import {
  ABUJA_JOS_WEATHER_BRIEF,
  PLATFORM_OPTIONS,
  getTemplateById,
} from '../data/demoWorkflows';
import { exportService } from '../services/exportService';
import { storageService } from '../services/storageService';
import { workflowService } from '../services/workflowService';
import type {
  AutomationPlatform,
  SavedWorkflowRecord,
  WorkflowDefinition,
  WorkflowGenerationResponse,
  WorkflowValidationResult,
} from '../types/workflow';
import { validateWorkflow } from '../utils/validateWorkflow';
import { PlatformImplementationGuide } from './PlatformImplementationGuide';
import { SaveWorkflowModal } from './SaveWorkflowModal';
import { UnderstandWorkflowSection } from './UnderstandWorkflowSection';
import {
  WorkflowCanvas,
  type WorkflowCanvasExportHandle,
} from './WorkflowCanvas';

interface NewWorkflowViewProps {
  draftBrief: string;
  selectedTemplateId: string | null;
  templateLoadNonce: number;
  loadedSavedRecord: SavedWorkflowRecord | null;
  savedLoadNonce: number;
  platform: AutomationPlatform;
  onDraftBriefChange: (value: string) => void;
  onSelectTemplateHint: (templateId: string | null) => void;
  onPlatformChange: (platform: AutomationPlatform) => void;
  onSavedWorkflowsChanged: () => void;
  onOpenTemplates: () => void;
  onOpenMyWorkflows: () => void;
}

export function NewWorkflowView({
  draftBrief,
  selectedTemplateId,
  templateLoadNonce,
  loadedSavedRecord,
  savedLoadNonce,
  platform,
  onDraftBriefChange,
  onSelectTemplateHint,
  onPlatformChange,
  onSavedWorkflowsChanged,
  onOpenTemplates,
  onOpenMyWorkflows,
}: NewWorkflowViewProps) {
  const [workflow, setWorkflow] = useState<WorkflowDefinition | null>(null);
  const [validation, setValidation] = useState<WorkflowValidationResult | null>(
    null
  );
  const [feedback, setFeedback] = useState<WorkflowGenerationResponse | null>(
    null
  );
  const [loadedBriefNotice, setLoadedBriefNotice] = useState<string | null>(
    null
  );
  const [composerCollapsed, setComposerCollapsed] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Saved workflow tracking & modal/toast state
  const [activeSavedRecord, setActiveSavedRecord] =
    useState<SavedWorkflowRecord | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveModalMode, setSaveModalMode] = useState<'create' | 'copy'>(
    'create'
  );
  const [saveToastMessage, setSaveToastMessage] = useState<string | null>(null);

  // Export & Copy state
  const canvasExportRef = useRef<WorkflowCanvasExportHandle | null>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [copiedExplanation, setCopiedExplanation] = useState(false);
  const [exportNotice, setExportNotice] = useState<{
    tone: 'error' | 'warning';
    message: string;
    suggestPdf?: boolean;
  } | null>(null);

  // Auto-dismiss save toast cleanly after 5 seconds
  useEffect(() => {
    if (!saveToastMessage) return;
    const timer = window.setTimeout(() => {
      setSaveToastMessage(null);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [saveToastMessage]);

  // Reset "Copied!" confirmation after 2.5 seconds
  useEffect(() => {
    if (!copiedExplanation) return;
    const timer = window.setTimeout(() => {
      setCopiedExplanation(false);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [copiedExplanation]);

  // React cleanly when user arrives via "Use Template"
  useEffect(() => {
    if (templateLoadNonce > 0 && selectedTemplateId) {
      const tpl = getTemplateById(selectedTemplateId);
      setFeedback(null);
      setWorkflow(null);
      setValidation(null);
      setActiveSavedRecord(null);
      setSaveToastMessage(null);
      setExportNotice(null);
      setComposerCollapsed(false);
      setLoadedBriefNotice(
        tpl
          ? `Template loaded: "${tpl.title}" — click Generate Workflow to render its diagram and platform guide.`
          : 'Template brief loaded — click Generate Workflow to render the diagram.'
      );
    }
  }, [templateLoadNonce, selectedTemplateId]);

  // React cleanly when user clicks "Open / Continue" on a saved workflow from My Workflows
  useEffect(() => {
    if (savedLoadNonce > 0 && loadedSavedRecord) {
      setFeedback(null);
      setLoadedBriefNotice(null);
      setSaveToastMessage(null);
      setExportNotice(null);
      setActiveSavedRecord(loadedSavedRecord);
      setWorkflow(loadedSavedRecord.workflow);
      setValidation(validateWorkflow(loadedSavedRecord.workflow));
      setComposerCollapsed(false);
    }
  }, [savedLoadNonce, loadedSavedRecord]);

  const handleLoadDemoBrief = () => {
    onDraftBriefChange(ABUJA_JOS_WEATHER_BRIEF);
    onSelectTemplateHint('daily-weather-email');
    setActiveSavedRecord(null);
    setFeedback(null);
    setSaveToastMessage(null);
    setExportNotice(null);
    setComposerCollapsed(false);
    setLoadedBriefNotice(
      'Abuja & Jos Weather Demo Brief loaded — click Generate Workflow to render the interactive diagram.'
    );
  };

  const handleLoadAndRenderDemoWorkflow = () => {
    onDraftBriefChange(ABUJA_JOS_WEATHER_BRIEF);
    onSelectTemplateHint('daily-weather-email');
    setActiveSavedRecord(null);
    setLoadedBriefNotice(null);
    setSaveToastMessage(null);
    setExportNotice(null);
    const result = workflowService.loadDemoWorkflow(platform);
    setFeedback(result);
    if (result.status === 'success' && result.workflow) {
      setWorkflow(result.workflow);
      setValidation(result.validation ?? null);
    }
  };

  const handleGenerateWorkflow = async () => {
    setIsGenerating(true);
    setLoadedBriefNotice(null);
    setSaveToastMessage(null);
    setExportNotice(null);
    try {
      const response = await workflowService.generateFromBrief(
        draftBrief,
        platform,
        selectedTemplateId
      );
      setFeedback(response);

      if (response.status === 'success' && response.workflow) {
        const matchesCurrentSaved =
          activeSavedRecord &&
          activeSavedRecord.workflow.id === response.workflow.id;

        if (matchesCurrentSaved && activeSavedRecord) {
          setWorkflow({
            ...response.workflow,
            title: activeSavedRecord.title,
          });
        } else {
          setActiveSavedRecord(null);
          setWorkflow(response.workflow);
        }
        setValidation(response.validation ?? null);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlatformChange = (nextPlatform: AutomationPlatform) => {
    onPlatformChange(nextPlatform);
    setExportNotice(null);
    if (workflow) {
      setWorkflow({
        ...workflow,
        platform: nextPlatform,
      });
    }
  };

  const handleClearBrief = () => {
    onDraftBriefChange('');
    onSelectTemplateHint(null);
    setActiveSavedRecord(null);
    setFeedback(null);
    setLoadedBriefNotice(null);
    setSaveToastMessage(null);
    setExportNotice(null);
  };

  const handleOpenSaveModal = (mode: 'create' | 'copy') => {
    if (!workflow) return;
    setSaveModalMode(mode);
    setSaveModalOpen(true);
  };

  const handleConfirmSaveModal = (chosenTitle: string) => {
    if (!workflow) return;
    const saved = storageService.saveWorkflow({
      title: chosenTitle,
      brief: draftBrief.trim() || workflow.sourceBrief,
      platform,
      workflow,
    });

    setActiveSavedRecord(saved);
    setWorkflow(saved.workflow);
    setSaveModalOpen(false);
    onSavedWorkflowsChanged();
    setSaveToastMessage(
      saveModalMode === 'copy'
        ? `Saved copy "${saved.title}" to My Workflows`
        : `Saved "${saved.title}" to My Workflows`
    );
  };

  const handleSaveChanges = () => {
    if (!workflow || !activeSavedRecord) return;
    const updated = storageService.updateWorkflow(activeSavedRecord.id, {
      title: activeSavedRecord.title,
      brief: draftBrief.trim() || workflow.sourceBrief,
      platform,
      workflow,
    });

    if (updated) {
      setActiveSavedRecord(updated);
      setWorkflow(updated.workflow);
      onSavedWorkflowsChanged();
      setSaveToastMessage(`Saved changes to "${updated.title}"`);
    } else {
      setActiveSavedRecord(null);
      handleOpenSaveModal('create');
    }
  };

  // Export Handlers (PNG, PDF, Print, Copy Explanation)
  const handleExportPng = async () => {
    if (!workflow) return;
    setExportNotice(null);
    setIsExportingPng(true);
    try {
      const snapshot = canvasExportRef.current?.getExportSnapshot();
      if (!snapshot || !snapshot.viewportElement) {
        throw new Error(
          'Diagram viewport is not ready yet. Please try again in a moment.'
        );
      }
      await exportService.exportWorkflowAsPng(
        workflow,
        platform,
        snapshot.nodes,
        snapshot.viewportElement
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to export the workflow diagram as PNG.';
      setExportNotice({
        tone: 'error',
        message: `PNG export failed: ${message}`,
      });
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleExportPdf = async () => {
    if (!workflow) return;
    setExportNotice(null);
    setIsExportingPdf(true);
    try {
      const snapshot = canvasExportRef.current?.getExportSnapshot();
      if (!snapshot || !snapshot.viewportElement) {
        throw new Error(
          'Diagram viewport is not ready yet. Please try again in a moment.'
        );
      }
      await exportService.exportWorkflowAsPdf(
        workflow,
        platform,
        snapshot.nodes,
        snapshot.viewportElement
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate the workflow PDF documentation.';
      setExportNotice({
        tone: 'error',
        message: `PDF export failed: ${message}`,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePrintWorkflow = () => {
    setExportNotice(null);
    try {
      const result = exportService.printWorkflow();
      if (result.status === 'iframe_blocked') {
        setExportNotice({
          tone: 'warning',
          message:
            result.message ??
            'Your browser preview blocked the print dialog—use Export PDF here, or print directly once deployed to Netlify.',
          suggestPdf: true,
        });
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to open print dialog.';
      setExportNotice({
        tone: 'error',
        message: `Print failed: ${message}`,
      });
    }
  };

  const handleCopyExplanation = async () => {
    if (!workflow) return;
    setExportNotice(null);
    try {
      await exportService.copyWorkflowExplanation(workflow, platform);
      setCopiedExplanation(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not copy workflow explanation to clipboard.';
      setExportNotice({
        tone: 'error',
        message: `Copy failed: ${message}`,
      });
    }
  };

  const platformName =
    PLATFORM_OPTIONS.find((item) => item.id === platform)?.name ??
    'Platform Independent';

  const modalInitialTitle =
    saveModalMode === 'copy'
      ? `${activeSavedRecord?.title || workflow?.title || 'Workflow'} (Copy)`
      : workflow?.title || 'Untitled Workflow';

  return (
    <div className="print-container mx-auto max-w-[1320px] space-y-6 pb-14">
      {/* Honest Demonstration Mode Banner (hidden when printing) */}
      <div
        role="status"
        className="no-print flex flex-col gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3.5 text-sm text-indigo-950 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 sm:mt-0" />
          <p className="text-xs leading-snug sm:text-[13px]">
            <span className="font-semibold text-indigo-950">
              Demonstration Mode:
            </span>{' '}
            Running with validated local sample data — no live AI API or API key
            is connected yet. Saved workflows and PNG/PDF exports run 100%
            locally in your browser.
          </p>
        </div>
        <span className="font-mono text-[11px] font-medium text-indigo-700 whitespace-nowrap shrink-0">
          Local Sample Data
        </span>
      </div>

      {/* Confirmation Toast Banner on Save / Update */}
      {saveToastMessage && (
        <div
          role="status"
          className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="text-xs font-semibold sm:text-sm">
              {saveToastMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenMyWorkflows}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 underline decoration-emerald-400 underline-offset-2 transition-colors hover:text-emerald-950 whitespace-nowrap"
          >
            <span>Open My Workflows</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Brief Composer Card (hidden when printing) */}
      <section className="no-print rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 px-6 py-5">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl text-balance">
              What automation do you want to build?
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Describe triggers, actions, conditional checks, and final outputs
              to plan your workflow diagram and platform build guide.
            </p>
          </div>

          {workflow && (
            <button
              type="button"
              onClick={() => setComposerCollapsed((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {composerCollapsed ? (
                <>
                  <ChevronDown className="h-4 w-4" />
                  <span>Edit Brief</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-4 w-4" />
                  <span>Hide Brief</span>
                </>
              )}
            </button>
          )}
        </div>

        {!composerCollapsed && (
          <div className="space-y-5 border-t border-slate-100 px-6 pb-6 pt-5">
            {/* Project Brief Textarea */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label
                  htmlFor="workflow-brief-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  Project Brief
                </label>
                {draftBrief.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBrief}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              <textarea
                id="workflow-brief-input"
                rows={4}
                value={draftBrief}
                onChange={(e) => {
                  onDraftBriefChange(e.target.value);
                  if (loadedBriefNotice) setLoadedBriefNotice(null);
                }}
                placeholder="Paste your project brief here. Explain what should trigger the automation, what actions should happen, any conditions, and the expected final result."
                className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
              />
              {loadedBriefNotice && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-blue-700">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>{loadedBriefNotice}</span>
                </p>
              )}
            </div>

            {/* Platform Selector (4 clickable cards) */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Target Automation Platform
                </span>
                <span className="text-[11px] text-slate-500">
                  Switches diagram tool labels, Node Inspector, and build guide
                  instantly
                </span>
              </div>
              <div
                role="group"
                aria-label="Target Automation Platform"
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {PLATFORM_OPTIONS.map((option) => {
                  const isSelected = platform === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handlePlatformChange(option.id)}
                      className={`flex flex-col items-start rounded-lg border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold whitespace-nowrap ${
                            isSelected ? 'text-blue-900' : 'text-slate-900'
                          }`}
                        >
                          {option.name}
                        </span>
                        {isSelected && (
                          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <span className="mt-0.5 text-xs text-slate-500">
                        {option.shortDescription}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary & Quick-Fill Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleGenerateWorkflow}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>
                  {isGenerating ? 'Generating…' : 'Generate Workflow'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleLoadDemoBrief}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-purple-300 hover:bg-purple-50/60 hover:text-purple-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap shrink-0"
              >
                <FileText className="h-4 w-4 text-purple-600" />
                <span>Load Abuja &amp; Jos Weather Demo Brief</span>
              </button>

              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
              >
                <LayoutGrid className="h-4 w-4 text-slate-500" />
                <span>Browse 7 Templates</span>
              </button>
            </div>

            {/* Validation / Clarification / Honest Demo Mode Mismatch Messages */}
            {feedback && feedback.status === 'clarification_needed' && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-amber-950">
                      More detail needed before generating a workflow
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900">
                      {feedback.message}
                    </p>
                    {feedback.suggestions && feedback.suggestions.length > 0 && (
                      <ul className="mt-2.5 space-y-1 text-xs text-amber-900">
                        {feedback.suggestions.map((suggestion) => (
                          <li key={suggestion} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-600" />
                            <span>{suggestion}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {feedback && feedback.status === 'demo_mismatch' && (
              <div
                role="status"
                className="rounded-lg border border-purple-200 bg-purple-50/60 p-4 text-sm text-purple-950"
              >
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-purple-950">
                      Custom brief parsing requires live AI (not connected yet)
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-purple-900">
                      {feedback.message}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleLoadAndRenderDemoWorkflow}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-purple-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-purple-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>Load Abuja &amp; Jos Demo Workflow</span>
                      </button>

                      <button
                        type="button"
                        onClick={onOpenTemplates}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-white px-3.5 py-2 text-xs font-semibold text-purple-900 transition-colors hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 whitespace-nowrap"
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Explore All 7 Templates</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {feedback && feedback.status === 'validation_error' && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50/80 p-4 text-sm text-red-950"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <div>
                    <div className="font-semibold">
                      Workflow structure validation failed
                    </div>
                    <p className="mt-1 text-xs text-red-900">
                      {feedback.message}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Print-Only Brand Header for window.print() */}
      {workflow && (
        <div className="hidden print:block border-b border-slate-300 pb-3">
          <div className="flex items-baseline justify-between">
            <div className="font-display text-sm font-extrabold tracking-tight text-blue-700">
              ATAMATIONFLOW — Describe. Visualize. Automate.
            </div>
            <div className="text-xs text-slate-600">
              Platform: {platformName}
              {workflow.isDemoData ? ' · Demonstration Mode (Sample Data)' : ''}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Workflow Diagram + Understand Your Workflow + Implementation Guide */}
      {workflow ? (
        <div className="space-y-6">
          <WorkflowCanvas
            workflow={workflow}
            platform={platform}
            onPlatformChange={handlePlatformChange}
            editingSavedTitle={activeSavedRecord?.title ?? null}
            exportHandleRef={canvasExportRef}
            exportErrorBanner={
              exportNotice ? (
                <div
                  role={exportNotice.tone === 'error' ? 'alert' : 'status'}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs ${
                    exportNotice.tone === 'warning'
                      ? 'bg-amber-50 text-amber-950'
                      : 'bg-red-50 text-red-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {exportNotice.tone === 'warning' ? (
                      <Info className="h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <span>{exportNotice.message}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {exportNotice.suggestPdf && (
                      <button
                        type="button"
                        disabled={isExportingPdf}
                        onClick={handleExportPdf}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100/70 whitespace-nowrap"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        <span>Export PDF</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExportNotice(null)}
                      aria-label="Dismiss notice"
                      className={`rounded p-1 ${
                        exportNotice.tone === 'warning'
                          ? 'text-amber-700 hover:bg-amber-100'
                          : 'text-red-600 hover:bg-red-100'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : null
            }
            headerActions={
              <>
                {/* Export & Copy Action Bar */}
                <div
                  role="group"
                  aria-label="Export and copy workflow"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    type="button"
                    disabled={isExportingPng || isExportingPdf}
                    onClick={handleExportPng}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
                  >
                    {isExportingPng ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                    ) : (
                      <ImageDown className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>{isExportingPng ? 'Exporting PNG…' : 'Export PNG'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isExportingPdf || isExportingPng}
                    onClick={handleExportPdf}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
                  >
                    {isExportingPdf ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-600" />
                    ) : (
                      <FileDown className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>{isExportingPdf ? 'Building PDF…' : 'Export PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrintWorkflow}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5 text-slate-500" />
                    <span>Print</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyExplanation}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0 ${
                      copiedExplanation
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {copiedExplanation ? (
                      <>
                        <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="h-3.5 w-3.5 text-slate-500" />
                        <span>Copy Explanation</span>
                      </>
                    )}
                  </button>
                </div>

                <span
                  aria-hidden="true"
                  className="hidden h-5 w-px bg-slate-200 sm:inline-block"
                />

                {/* Save Controls */}
                {activeSavedRecord ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveChanges}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save Changes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenSaveModal('copy')}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Save as Copy</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenSaveModal('create')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Workflow</span>
                  </button>
                )}
              </>
            }
          />
          <UnderstandWorkflowSection
            workflow={workflow}
            platform={platform}
            validation={validation}
          />
          <PlatformImplementationGuide
            workflow={workflow}
            platform={platform}
            onPlatformChange={handlePlatformChange}
          />
        </div>
      ) : (
        <section className="no-print flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <GitBranch className="h-6 w-6" strokeWidth={2} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Interactive Workflow Diagram Canvas
          </h2>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-500">
            Load the Abuja &amp; Jos Weather Demo Brief—or choose any of the 7
            beginner templates—then click{' '}
            <span className="font-medium text-slate-700">Generate Workflow</span>{' '}
            to render the light dotted diagram, plain-English walkthrough,
            platform build guide, and PNG/PDF exports.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span>Dynamic Zapier · Make.com · n8n Nodes</span>
            <span aria-hidden="true">·</span>
            <span>Export PNG &amp; PDF</span>
            <span aria-hidden="true">·</span>
            <span>Save &amp; Continue Locally</span>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleLoadAndRenderDemoWorkflow}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Preview Abuja &amp; Jos Demo Diagram</span>
            </button>

            <button
              type="button"
              onClick={onOpenTemplates}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 whitespace-nowrap"
            >
              <LayoutGrid className="h-4 w-4 text-slate-500" />
              <span>Browse Templates</span>
            </button>
          </div>
        </section>
      )}

      {/* Save / Save as Copy Modal */}
      <SaveWorkflowModal
        isOpen={saveModalOpen}
        mode={saveModalMode}
        initialTitle={modalInitialTitle}
        platformName={platformName}
        nodeCount={workflow?.nodes.length ?? 0}
        onConfirm={handleConfirmSaveModal}
        onClose={() => setSaveModalOpen(false)}
      />
    </div>
  );
}
