import { getNodesBounds, getViewportForBounds } from '@xyflow/react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { PLATFORM_OPTIONS } from '../data/demoWorkflows';
import type { AutomationPlatform, WorkflowDefinition } from '../types/workflow';
import {
  WORKFLOW_NODE_HEIGHT,
  WORKFLOW_NODE_WIDTH,
  type WorkflowFlowNode,
} from '../utils/layoutGraph';
import { NODE_TYPE_SPECS } from '../utils/nodeStyles';

export interface DiagramPngCapture {
  dataUrl: string;
  width: number;
  height: number;
}

function getPlatformDisplayName(platform: AutomationPlatform): string {
  return (
    PLATFORM_OPTIONS.find((item) => item.id === platform)?.name ??
    'Platform Independent'
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function buildExportFilename(
  workflowTitle: string,
  platform: AutomationPlatform,
  extension: 'png' | 'pdf'
): string {
  const titleSlug = slugify(workflowTitle) || 'automation-workflow';
  const platformSlug = slugify(platform);
  return `${titleSlug}-${platformSlug}.${extension}`;
}

/**
 * Sanitizes Unicode characters that standard PDF Latin-1 fonts (Helvetica)
 * cannot encode directly, preventing garbled glyphs in exported PDFs.
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/—/g, ' - ')
    .replace(/–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/·/g, '|');
}

function triggerFileDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Captures the React Flow viewport (.react-flow__viewport) at high resolution (2x)
 * with exact bounds covering every node and generous padding so nothing is cropped.
 */
export async function captureWorkflowDiagramPng(
  nodes: WorkflowFlowNode[],
  viewportElement: HTMLElement
): Promise<DiagramPngCapture> {
  if (!nodes || nodes.length === 0) {
    throw new Error('Cannot export PNG: no workflow nodes are present on the canvas.');
  }
  if (!viewportElement) {
    throw new Error('Cannot locate the React Flow diagram viewport element.');
  }

  // Ensure every node has explicit width/height for accurate bounds calculation
  const normalizedNodes = nodes.map((node) => ({
    ...node,
    width: node.measured?.width ?? node.width ?? WORKFLOW_NODE_WIDTH,
    height: node.measured?.height ?? node.height ?? WORKFLOW_NODE_HEIGHT,
  }));

  const nodesBounds = getNodesBounds(normalizedNodes);
  const padding = 72;
  const imageWidth = Math.max(960, Math.ceil(nodesBounds.width + padding * 2));
  const imageHeight = Math.max(520, Math.ceil(nodesBounds.height + padding * 2));

  const viewport = getViewportForBounds(
    nodesBounds,
    imageWidth,
    imageHeight,
    0.25,
    2,
    0.08
  );

  const captureOptions = {
    backgroundColor: '#f8fafc',
    width: imageWidth,
    height: imageHeight,
    pixelRatio: 2,
    cacheBust: true,
    style: {
      width: `${imageWidth}px`,
      height: `${imageHeight}px`,
      transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
      transformOrigin: '0 0',
    },
  };

  try {
    const dataUrl = await toPng(viewportElement, captureOptions);
    return { dataUrl, width: imageWidth, height: imageHeight };
  } catch {
    // Fallback if cross-origin Google Fonts stylesheets block cssRules inspection
    const dataUrl = await toPng(viewportElement, {
      ...captureOptions,
      skipFonts: true,
    });
    return { dataUrl, width: imageWidth, height: imageHeight };
  }
}

/**
 * A. Export Workflow Diagram as crisp high-resolution PNG.
 */
export async function exportWorkflowAsPng(
  workflow: WorkflowDefinition,
  platform: AutomationPlatform,
  nodes: WorkflowFlowNode[],
  viewportElement: HTMLElement
): Promise<string> {
  const capture = await captureWorkflowDiagramPng(nodes, viewportElement);
  const filename = buildExportFilename(workflow.title, platform, 'png');
  triggerFileDownload(capture.dataUrl, filename);
  return filename;
}

/**
 * B. Export complete multi-page A4 Workflow Documentation as PDF using jsPDF.
 */
export async function exportWorkflowAsPdf(
  workflow: WorkflowDefinition,
  platform: AutomationPlatform,
  nodes: WorkflowFlowNode[],
  viewportElement: HTMLElement
): Promise<string> {
  const capture = await captureWorkflowDiagramPng(nodes, viewportElement);
  const platformName = getPlatformDisplayName(platform);
  const guide = workflow.platformGuides[platform];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const marginTop = 18;
  const marginBottom = 18;
  const contentWidth = pageWidth - marginX * 2;
  let cursorY = marginTop;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - marginBottom) {
      doc.addPage();
      cursorY = marginTop;
    }
  };

  const addSectionHeading = (title: string) => {
    ensureSpace(14);
    cursorY += 3;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.35);
    doc.line(marginX, cursorY, pageWidth - marginX, cursorY);
    cursorY += 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(title), marginX, cursorY);
    cursorY += 6;
  };

  const addWrappedParagraph = (
    text: string,
    options?: {
      fontSize?: number;
      fontStyle?: 'normal' | 'bold';
      color?: [number, number, number];
      indent?: number;
      lineHeight?: number;
      spaceAfter?: number;
    }
  ) => {
    const fontSize = options?.fontSize ?? 9.5;
    const fontStyle = options?.fontStyle ?? 'normal';
    const [r, g, b] = options?.color ?? [51, 65, 85];
    const indent = options?.indent ?? 0;
    const lineHeight = options?.lineHeight ?? 4.6;
    const spaceAfter = options?.spaceAfter ?? 2.5;

    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(r, g, b);

    const lines = doc.splitTextToSize(
      sanitizePdfText(text),
      contentWidth - indent
    ) as string[];

    for (const line of lines) {
      ensureSpace(lineHeight + 1);
      doc.text(line, marginX + indent, cursorY);
      cursorY += lineHeight;
    }
    cursorY += spaceAfter;
  };

  // 1. HEADER & BRANDING
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(marginX, cursorY, contentWidth, 30, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text('ATAMATIONFLOW', marginX + 5, cursorY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Describe. Visualize. Automate.', marginX + 41, cursorY + 7);

  const exportDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());
  doc.text(exportDate, pageWidth - marginX - 5, cursorY + 7, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(workflow.title),
    contentWidth - 10
  ) as string[];
  doc.text(titleLines[0] ?? 'Workflow Blueprint', marginX + 5, cursorY + 15.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const metaLine = `Target Platform: ${platformName}  |  ${workflow.nodes.length} Nodes  |  ${workflow.branches.length} ${
    workflow.branches.length === 1 ? 'Branch' : 'Branches'
  }`;
  doc.text(sanitizePdfText(metaLine), marginX + 5, cursorY + 23);

  cursorY += 35;

  if (workflow.isDemoData) {
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.roundedRect(marginX, cursorY, contentWidth, 9, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(55, 48, 163);
    doc.text(
      'Demonstration Mode (Sample Data) - Generated from validated local ATAMATIONFLOW blueprints.',
      marginX + 4,
      cursorY + 5.8
    );
    cursorY += 13;
  }

  // 2. PROJECT OBJECTIVE, ASSUMPTIONS & MISSING INFO
  addSectionHeading('1. Project Objective & Planning Assumptions');
  addWrappedParagraph(`Objective: ${workflow.objective}`, {
    fontSize: 9.5,
    color: [30, 41, 59],
    spaceAfter: 3,
  });

  if (workflow.assumptions.length > 0) {
    addWrappedParagraph('Planning Assumptions:', {
      fontSize: 9.5,
      fontStyle: 'bold',
      color: [15, 23, 42],
      spaceAfter: 1.5,
    });
    for (const item of workflow.assumptions) {
      addWrappedParagraph(`- [${item.category}] ${item.statement}`, {
        fontSize: 9,
        indent: 3,
        lineHeight: 4.3,
        spaceAfter: 1.5,
      });
    }
  }

  if (workflow.missingInfo.length > 0) {
    cursorY += 1;
    addWrappedParagraph('Missing Information to Confirm Before Building:', {
      fontSize: 9.5,
      fontStyle: 'bold',
      color: [146, 64, 14],
      spaceAfter: 1.5,
    });
    for (const info of workflow.missingInfo) {
      addWrappedParagraph(`- ${info}`, {
        fontSize: 9,
        color: [120, 53, 15],
        indent: 3,
        lineHeight: 4.3,
        spaceAfter: 1.5,
      });
    }
  }

  // 3. EMBEDDED WORKFLOW DIAGRAM PNG
  addSectionHeading(`2. Workflow Diagram (${platformName})`);
  const aspectRatio = capture.height / capture.width;
  let drawWidth = contentWidth;
  let drawHeight = drawWidth * aspectRatio;
  const maxDiagramHeight = 135;

  if (drawHeight > maxDiagramHeight) {
    drawHeight = maxDiagramHeight;
    drawWidth = drawHeight / aspectRatio;
  }

  ensureSpace(drawHeight + 8);
  const imgX = marginX + (contentWidth - drawWidth) / 2;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(imgX - 0.5, cursorY - 0.5, drawWidth + 1, drawHeight + 1);
  doc.addImage(capture.dataUrl, 'PNG', imgX, cursorY, drawWidth, drawHeight);
  cursorY += drawHeight + 6;

  // 4. CONDITIONAL & PARALLEL BRANCH EXPLANATIONS
  addSectionHeading('3. Conditional & Branch Architecture');
  addWrappedParagraph(workflow.branchExplanation, {
    fontSize: 9.5,
    spaceAfter: 3,
  });
  for (let i = 0; i < workflow.branches.length; i += 1) {
    const branch = workflow.branches[i];
    addWrappedParagraph(`0${i + 1}. ${branch.name}: ${branch.summary}`, {
      fontSize: 9,
      indent: 3,
      lineHeight: 4.4,
      spaceAfter: 1.8,
    });
  }

  // 5. STEP-BY-STEP "UNDERSTAND YOUR WORKFLOW" BREAKDOWN
  addSectionHeading(
    `4. Understand Your Workflow (${workflow.nodes.length} Steps)`
  );

  for (const node of workflow.nodes) {
    const spec = NODE_TYPE_SPECS[node.type];
    const platformSpec = node.platformSpecs[platform];

    ensureSpace(34);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, cursorY, contentWidth, 8, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const stepHeader = `Step ${node.stepNumber}: ${node.label} [${spec.label}]`;
    doc.text(sanitizePdfText(stepHeader), marginX + 3, cursorY + 5.4);
    cursorY += 11;

    addWrappedParagraph(
      `${platformName} Tool: ${platformSpec.tool} (${platformSpec.operation})`,
      {
        fontSize: 8.8,
        fontStyle: 'bold',
        color: [37, 99, 235],
        indent: 2,
        lineHeight: 4.2,
        spaceAfter: 1.5,
      }
    );
    addWrappedParagraph(`What it does: ${node.description}`, {
      fontSize: 9,
      indent: 2,
      lineHeight: 4.3,
      spaceAfter: 1.5,
    });
    addWrappedParagraph(`Why it is needed: ${node.whyNeeded}`, {
      fontSize: 9,
      indent: 2,
      lineHeight: 4.3,
      spaceAfter: 1.5,
    });
    addWrappedParagraph(`Inputs: ${node.inputs.join('; ')}`, {
      fontSize: 8.5,
      color: [71, 85, 105],
      indent: 2,
      lineHeight: 4.1,
      spaceAfter: 1.2,
    });
    addWrappedParagraph(`Outputs: ${node.outputs.join('; ')}`, {
      fontSize: 8.5,
      color: [71, 85, 105],
      indent: 2,
      lineHeight: 4.1,
      spaceAfter: 1.2,
    });
    addWrappedParagraph(`Next Connection: ${node.connectionSummary}`, {
      fontSize: 8.8,
      fontStyle: 'bold',
      color: [30, 41, 59],
      indent: 2,
      lineHeight: 4.2,
      spaceAfter: 4,
    });
  }

  // 6. PLATFORM-SPECIFIC IMPLEMENTATION GUIDE
  addSectionHeading(`5. How to Build This in ${platformName}`);
  addWrappedParagraph(guide.overview, { fontSize: 9.5, spaceAfter: 2.5 });
  addWrappedParagraph(`Architecture Note: ${guide.architectureNote}`, {
    fontSize: 9,
    fontStyle: 'bold',
    color: [30, 64, 175],
    spaceAfter: 4,
  });

  for (const step of guide.steps) {
    ensureSpace(28);
    addWrappedParagraph(
      `Step ${step.stepNumber} - ${step.title} (${step.appOrService}: ${step.triggerOrActionName})`,
      {
        fontSize: 9.8,
        fontStyle: 'bold',
        color: [15, 23, 42],
        spaceAfter: 1.5,
      }
    );

    if (step.verifyModuleName) {
      addWrappedParagraph(`Verify in ${platformName}: ${step.verifyModuleName}`, {
        fontSize: 8.6,
        fontStyle: 'bold',
        color: [146, 64, 14],
        indent: 3,
        lineHeight: 4.1,
        spaceAfter: 1.5,
      });
    }

    for (const cfg of step.configurationFields) {
      addWrappedParagraph(`- ${cfg.field}: ${cfg.valueExample}`, {
        fontSize: 8.6,
        color: [51, 65, 85],
        indent: 4,
        lineHeight: 4.1,
        spaceAfter: 1,
      });
    }

    addWrappedParagraph(`Connect Next: ${step.nextConnection}`, {
      fontSize: 8.8,
      color: [30, 41, 59],
      indent: 3,
      lineHeight: 4.2,
      spaceAfter: step.tip ? 1 : 3.5,
    });

    if (step.tip) {
      addWrappedParagraph(`Tip: ${step.tip}`, {
        fontSize: 8.5,
        color: [100, 116, 139],
        indent: 3,
        lineHeight: 4.1,
        spaceAfter: 3.5,
      });
    }
  }

  if (guide.verificationNotices.length > 0) {
    addWrappedParagraph(`Items to Verify Inside ${platformName}:`, {
      fontSize: 9.5,
      fontStyle: 'bold',
      color: [146, 64, 14],
      spaceAfter: 1.5,
    });
    for (const notice of guide.verificationNotices) {
      addWrappedParagraph(`- ${notice}`, {
        fontSize: 8.8,
        color: [120, 53, 15],
        indent: 3,
        lineHeight: 4.2,
        spaceAfter: 1.5,
      });
    }
  }

  if (guide.limitationsAndAlternatives.length > 0) {
    cursorY += 1.5;
    addWrappedParagraph('Platform Limitations & Realistic Alternatives:', {
      fontSize: 9.5,
      fontStyle: 'bold',
      color: [55, 48, 163],
      spaceAfter: 1.5,
    });
    for (const item of guide.limitationsAndAlternatives) {
      addWrappedParagraph(`- ${item.title}: ${item.detail}`, {
        fontSize: 8.8,
        color: [30, 41, 59],
        indent: 3,
        lineHeight: 4.2,
        spaceAfter: 1,
      });
      addWrappedParagraph(`Alternative: ${item.alternative}`, {
        fontSize: 8.6,
        color: [71, 85, 105],
        indent: 6,
        lineHeight: 4.1,
        spaceAfter: 2,
      });
    }
  }

  // Running footer page numbers across every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `ATAMATIONFLOW | ${sanitizePdfText(workflow.title)} (${platformName})`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: 'right',
    });
  }

  const filename = buildExportFilename(workflow.title, platform, 'pdf');
  doc.save(filename);
  return filename;
}

export interface PrintWorkflowResult {
  status: 'printed' | 'iframe_blocked';
  message?: string;
}

const IFRAME_PRINT_BLOCKED_MESSAGE =
  'Your browser preview blocked the print dialog—use Export PDF here, or print directly once deployed to Netlify.';

/**
 * C. Print Workflow cleanly via browser print engine styled by @media print rules.
 * Detects restricted preview iframes (such as Google AI Studio) where window.print()
 * is blocked or suppressed silently, returning a clear user-facing fallback notice.
 */
export function printWorkflow(): PrintWorkflowResult {
  if (typeof window === 'undefined' || typeof window.print !== 'function') {
    return {
      status: 'iframe_blocked',
      message: IFRAME_PRINT_BLOCKED_MESSAGE,
    };
  }

  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = window.self !== window.top;
  } catch {
    // Cross-origin frame access throws -> definitely embedded in a preview iframe
    isEmbeddedIframe = true;
  }

  if (!isEmbeddedIframe) {
    window.print();
    return { status: 'printed' };
  }

  // Inside an embedded iframe, listen for beforeprint while attempting window.print().
  // Sandboxed preview iframes without allow-modals silently ignore window.print()
  // without firing beforeprint.
  let beforePrintFired = false;
  const handleBeforePrint = () => {
    beforePrintFired = true;
  };

  window.addEventListener('beforeprint', handleBeforePrint);
  try {
    window.print();
  } catch {
    window.removeEventListener('beforeprint', handleBeforePrint);
    return {
      status: 'iframe_blocked',
      message: IFRAME_PRINT_BLOCKED_MESSAGE,
    };
  }
  window.removeEventListener('beforeprint', handleBeforePrint);

  if (!beforePrintFired) {
    return {
      status: 'iframe_blocked',
      message: IFRAME_PRINT_BLOCKED_MESSAGE,
    };
  }

  return { status: 'printed' };
}

/**
 * Formats a clean, readable Markdown/plain-text explanation for clipboard copy.
 */
export function formatWorkflowExplanationText(
  workflow: WorkflowDefinition,
  platform: AutomationPlatform
): string {
  const platformName = getPlatformDisplayName(platform);
  const guide = workflow.platformGuides[platform];
  const lines: string[] = [];

  lines.push(`# ${workflow.title}`);
  lines.push(`Platform: ${platformName}`);
  if (workflow.isDemoData) {
    lines.push('Mode: Demonstration Mode (Validated Local Sample Data)');
  }
  lines.push('');

  lines.push('## Objective');
  lines.push(workflow.objective);
  lines.push('');

  lines.push('## Branch & Execution Overview');
  lines.push(workflow.branchExplanation);
  for (let i = 0; i < workflow.branches.length; i += 1) {
    const branch = workflow.branches[i];
    lines.push(`${i + 1}. ${branch.name}: ${branch.summary}`);
  }
  lines.push('');

  if (workflow.assumptions.length > 0) {
    lines.push('## Planning Assumptions');
    for (const item of workflow.assumptions) {
      lines.push(`- [${item.category}] ${item.statement}`);
    }
    lines.push('');
  }

  if (workflow.missingInfo.length > 0) {
    lines.push('## Missing Info to Confirm');
    for (const info of workflow.missingInfo) {
      lines.push(`- ${info}`);
    }
    lines.push('');
  }

  lines.push(`## Understand Your Workflow (${workflow.nodes.length} Steps)`);
  for (const node of workflow.nodes) {
    const spec = NODE_TYPE_SPECS[node.type];
    const pSpec = node.platformSpecs[platform];
    lines.push(`### Step ${node.stepNumber}: ${node.label} (${spec.label})`);
    lines.push(`- ${platformName} Tool: ${pSpec.tool} — ${pSpec.operation}`);
    lines.push(`- What it does: ${node.description}`);
    lines.push(`- Why it is needed: ${node.whyNeeded}`);
    lines.push(`- Inputs: ${node.inputs.join('; ')}`);
    lines.push(`- Outputs: ${node.outputs.join('; ')}`);
    lines.push(`- Next connection: ${node.connectionSummary}`);
    lines.push('');
  }

  lines.push(`## How to Build This in ${platformName}`);
  lines.push(guide.overview);
  lines.push(`Architecture Note: ${guide.architectureNote}`);
  lines.push('');

  for (const step of guide.steps) {
    lines.push(
      `### Step ${step.stepNumber}: ${step.title} (${step.appOrService} — ${step.triggerOrActionName})`
    );
    if (step.verifyModuleName) {
      lines.push(`- Verify in ${platformName}: ${step.verifyModuleName}`);
    }
    for (const cfg of step.configurationFields) {
      lines.push(`- ${cfg.field}: ${cfg.valueExample}`);
    }
    lines.push(`- Connect Next: ${step.nextConnection}`);
    if (step.tip) {
      lines.push(`- Tip: ${step.tip}`);
    }
    lines.push('');
  }

  if (guide.limitationsAndAlternatives.length > 0) {
    lines.push('## Platform Limitations & Realistic Alternatives');
    for (const item of guide.limitationsAndAlternatives) {
      lines.push(`- ${item.title}: ${item.detail} Alternative: ${item.alternative}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

/**
 * D. Copy Workflow Explanation to clipboard with safe textarea fallback
 * when browser/iframe clipboard permissions are restricted.
 */
export async function copyWorkflowExplanation(
  workflow: WorkflowDefinition,
  platform: AutomationPlatform
): Promise<string> {
  const text = formatWorkflowExplanationText(workflow, platform);

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return text;
    } catch {
      // Fall through to execCommand fallback below
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (ok) {
      return text;
    }
  }

  throw new Error(
    'Unable to access clipboard in this browser context. Try exporting as PDF instead.'
  );
}

export const exportService = {
  buildExportFilename,
  captureWorkflowDiagramPng,
  exportWorkflowAsPng,
  exportWorkflowAsPdf,
  printWorkflow,
  formatWorkflowExplanationText,
  copyWorkflowExplanation,
};
