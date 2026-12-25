import Dexie, { type Table } from 'dexie';
import type { EvidenceCategoryId } from '../data/evidenceCategories';

export type StopLossRecord = {
  id: 'primary';
  completedStepIds: string[];
  updatedAt: string;
};

export type EvidenceRecord = {
  id: string;
  categoryId: EvidenceCategoryId;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  collectedAt: string;
  deviceLabel: string;
  method: 'file-picker' | 'camera';
  note: string;
  sha256: string;
};

export type EvidenceFileRecord = {
  id: string;
  data: ArrayBuffer;
};

export type EvidenceConsentRecord = {
  categoryId: EvidenceCategoryId;
  granted: boolean;
  updatedAt: string;
};

export type TimelineEventRecord = {
  id: string;
  occurredAt: string;
  title: string;
  detail: string;
  evidenceId?: string;
};

export type TransactionRecord = {
  id: string;
  occurredAt: string;
  amountFen: number;
  direction: 'outgoing' | 'returned';
  fromAccount: string;
  toAccount: string;
  toName: string;
  channel: string;
  evidenceId?: string;
  note: string;
};

export type NextStepRecord = {
  id: string;
  completed: boolean;
  dueDate: string;
  updatedAt: string;
};

export type ProgressRecord = {
  id: 'primary';
  receiptNumber: string;
  acceptingUnit: string;
  contactDate: string;
  statusNote: string;
  followUpNotes: string;
  updatedAt: string;
};

export type AuditLogRecord = {
  id?: number;
  createdAt: string;
  action:
    | 'evidence-consent-granted'
    | 'evidence-consent-revoked'
    | 'evidence-imported'
    | 'timeline-event-added'
    | 'timeline-event-deleted'
    | 'transaction-added'
    | 'transaction-deleted'
    | 'next-step-updated'
    | 'progress-updated';
  targetId: string;
  details?: string;
};

class ScamReliefDatabase extends Dexie {
  stopLossRecords!: Table<StopLossRecord, StopLossRecord['id']>;
  evidenceRecords!: Table<EvidenceRecord, EvidenceRecord['id']>;
  evidenceFiles!: Table<EvidenceFileRecord, EvidenceFileRecord['id']>;
  evidenceConsents!: Table<EvidenceConsentRecord, EvidenceConsentRecord['categoryId']>;
  timelineEvents!: Table<TimelineEventRecord, TimelineEventRecord['id']>;
  transactions!: Table<TransactionRecord, TransactionRecord['id']>;
  nextStepRecords!: Table<NextStepRecord, NextStepRecord['id']>;
  progressRecords!: Table<ProgressRecord, ProgressRecord['id']>;
  auditLog!: Table<AuditLogRecord, number>;

  constructor() {
    super('scam-relief-kit');
    this.version(1).stores({
      stopLossRecords: 'id',
    });
    this.version(2).stores({
      stopLossRecords: 'id',
      evidenceRecords: 'id, categoryId, collectedAt, sha256',
      evidenceFiles: 'id',
      evidenceConsents: 'categoryId',
      auditLog: '++id, createdAt, action, targetId',
    });
    this.version(3).stores({
      stopLossRecords: 'id',
      evidenceRecords: 'id, categoryId, collectedAt, sha256',
      evidenceFiles: 'id',
      evidenceConsents: 'categoryId',
      timelineEvents: 'id, occurredAt',
      transactions: 'id, occurredAt, direction, toAccount, evidenceId',
      auditLog: '++id, createdAt, action, targetId',
    });
    this.version(4).stores({
      stopLossRecords: 'id',
      evidenceRecords: 'id, categoryId, collectedAt, sha256',
      evidenceFiles: 'id',
      evidenceConsents: 'categoryId',
      timelineEvents: 'id, occurredAt',
      transactions: 'id, occurredAt, direction, toAccount, evidenceId',
      nextStepRecords: 'id, updatedAt',
      progressRecords: 'id',
      auditLog: '++id, createdAt, action, targetId',
    });
  }
}

export const db = new ScamReliefDatabase();
