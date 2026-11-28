/**
 * What the report pages and the Report to IT form expect from the API.
 * The draft API returns only some of these fields; docs/API.md lists the endpoints.
 */

export const REPORT_STATUSES = ['NEW', 'NEEDS_INFO', 'AWAITING_APPROVAL', 'IN_PROGRESS', 'IN_REVIEW', 'RESOLVED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_CATEGORIES = ['BUG', 'REQUEST', 'DUPLICATE', 'NEEDS_INFO'] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_IMPACTS = ['BLOCKS_CARE', 'SLOWS_WORK', 'MINOR'] as const;
export type ReportImpact = (typeof REPORT_IMPACTS)[number];

export const AGENT_SCOPES = ['reports:read', 'reports:triage', 'reports:comment', 'reports:fix'] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];

export const LIMITS = {
  descriptionMin: 5,
  descriptionMax: 2000,
  tokenMaxDays: 90,
} as const;

export const STATUS_LABEL: Record<ReportStatus, string> = {
  NEW: 'New',
  NEEDS_INFO: 'Needs info',
  AWAITING_APPROVAL: 'Awaiting approval',
  IN_PROGRESS: 'In progress',
  IN_REVIEW: 'In review',
  RESOLVED: 'Resolved',
};

export const CATEGORY_LABEL: Record<ReportCategory, string> = {
  BUG: 'Bug',
  REQUEST: 'Request',
  DUPLICATE: 'Duplicate',
  NEEDS_INFO: 'Needs info',
};

export const IMPACT_LABEL: Record<ReportImpact, string> = {
  BLOCKS_CARE: 'Blocks patient care',
  SLOWS_WORK: 'Slows my work',
  MINOR: 'Minor',
};

export type CommentAuthor = 'REPORTER' | 'IT' | 'AGENT';

export interface ReportComment {
  id: string;
  author: CommentAuthor;
  authorName: string | null;
  body: string;
  createdAt: string;
}

/** A report as its reporter sees it. IT staff also get `reporter`. */
export interface ReportView {
  id: string;
  description: string;
  pageUrl: string;
  buildId: string | null;
  reporterRole: string | null;
  impact: ReportImpact;
  status: ReportStatus;
  category: ReportCategory | null;
  consoleErrors: string[];
  hasScreenshot: boolean;
  createdAt: string;
  resolvedAt: string | null;
  /** The agent's pull request with the fix, once IT approved the report and the agent sent it. */
  pullRequestUrl: string | null;
  comments: ReportComment[];
  reporter?: { name: string; email: string };
}

export interface AgentTokenView {
  id: string;
  name: string;
  prefix: string;
  scopes: AgentScope[];
  expiresAt: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
  lastUsedIp: string | null;
  createdAt: string;
  createdBy: string;
}

/** Returned once, when a token is created or rotated. */
export interface CreatedAgentToken {
  token: string;
  record: AgentTokenView;
}

export interface AuditEntry {
  id: string;
  tokenId: string;
  tokenName: string;
  action: string;
  reportId: string | null;
  ip: string | null;
  detail: unknown;
  createdAt: string;
}
