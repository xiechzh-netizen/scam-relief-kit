import type { EvidenceCategoryId } from '../data/evidenceCategories';
import {
  db,
  type EvidenceConsentRecord,
  type EvidenceRecord,
  type AuditLogRecord,
  type NextStepRecord,
  type ProgressRecord,
  type StopLossRecord,
  type TimelineEventRecord,
  type TransactionRecord,
} from './schema';

export type LocalDataSnapshot = {
  stopLossRecords: StopLossRecord[];
  evidenceRecords: EvidenceRecord[];
  evidenceConsents: EvidenceConsentRecord[];
  timelineEvents: TimelineEventRecord[];
  transactions: TransactionRecord[];
  nextStepRecords: NextStepRecord[];
  progressRecords: ProgressRecord[];
  auditLog: AuditLogRecord[];
};

const stopLossRecordId = 'primary';

export async function getCompletedStopLossSteps(): Promise<string[]> {
  const record = await db.stopLossRecords.get(stopLossRecordId);
  return record?.completedStepIds ?? [];
}

export async function saveCompletedStopLossSteps(completedStepIds: string[]): Promise<void> {
  await db.stopLossRecords.put({
    id: stopLossRecordId,
    completedStepIds,
    updatedAt: new Date().toISOString(),
  });
}

export async function getEvidenceConsents(): Promise<EvidenceConsentRecord[]> {
  return db.evidenceConsents.toArray();
}

export async function getEvidenceConsent(
  categoryId: EvidenceCategoryId,
): Promise<EvidenceConsentRecord | undefined> {
  return db.evidenceConsents.get(categoryId);
}

export async function setEvidenceConsent(
  categoryId: EvidenceCategoryId,
  granted: boolean,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  await db.transaction('rw', db.evidenceConsents, db.auditLog, async () => {
    await db.evidenceConsents.put({ categoryId, granted, updatedAt });
    await db.auditLog.add({
      createdAt: updatedAt,
      action: granted ? 'evidence-consent-granted' : 'evidence-consent-revoked',
      targetId: categoryId,
    });
  });
}

export async function getEvidenceRecords(): Promise<EvidenceRecord[]> {
  return db.evidenceRecords.orderBy('collectedAt').reverse().toArray();
}

export async function getEvidenceRecord(id: string): Promise<EvidenceRecord | undefined> {
  return db.evidenceRecords.get(id);
}

export async function getEvidenceFile(id: string): Promise<ArrayBuffer | undefined> {
  const record = await db.evidenceFiles.get(id);
  return record?.data;
}

export async function persistEvidence(
  evidence: EvidenceRecord,
  data: ArrayBuffer,
): Promise<{ kind: 'stored'; id: string } | { kind: 'duplicate'; id: string }> {
  return db.transaction(
    'rw',
    db.evidenceConsents,
    db.evidenceRecords,
    db.evidenceFiles,
    db.auditLog,
    async () => {
      const consent = await db.evidenceConsents.get(evidence.categoryId);
      if (!consent?.granted) {
        throw new Error('未获得此类证据的本机采集授权；文件未保存。');
      }

      const existing = await db.evidenceRecords.where('sha256').equals(evidence.sha256).first();
      if (existing) return { kind: 'duplicate', id: existing.id };

      await db.evidenceRecords.add(evidence);
      await db.evidenceFiles.add({ id: evidence.id, data });
      await db.auditLog.add({
        createdAt: evidence.collectedAt,
        action: 'evidence-imported',
        targetId: evidence.id,
        details: evidence.sha256,
      });
      return { kind: 'stored', id: evidence.id };
    },
  );
}

export async function getTimelineEvents(): Promise<TimelineEventRecord[]> {
  return db.timelineEvents.orderBy('occurredAt').reverse().toArray();
}

export async function addTimelineEvent(event: TimelineEventRecord): Promise<void> {
  const createdAt = new Date().toISOString();
  await db.transaction('rw', db.timelineEvents, db.auditLog, async () => {
    await db.timelineEvents.add(event);
    await db.auditLog.add({
      createdAt,
      action: 'timeline-event-added',
      targetId: event.id,
    });
  });
}

export async function deleteTimelineEvent(id: string): Promise<void> {
  const createdAt = new Date().toISOString();
  await db.transaction('rw', db.timelineEvents, db.auditLog, async () => {
    await db.timelineEvents.delete(id);
    await db.auditLog.add({
      createdAt,
      action: 'timeline-event-deleted',
      targetId: id,
    });
  });
}

export async function getTransactions(): Promise<TransactionRecord[]> {
  return db.transactions.orderBy('occurredAt').reverse().toArray();
}

export async function addTransaction(transaction: TransactionRecord): Promise<void> {
  const createdAt = new Date().toISOString();
  await db.transaction('rw', db.transactions, db.auditLog, async () => {
    await db.transactions.add(transaction);
    await db.auditLog.add({
      createdAt,
      action: 'transaction-added',
      targetId: transaction.id,
    });
  });
}

export async function deleteTransaction(id: string): Promise<void> {
  const createdAt = new Date().toISOString();
  await db.transaction('rw', db.transactions, db.auditLog, async () => {
    await db.transactions.delete(id);
    await db.auditLog.add({
      createdAt,
      action: 'transaction-deleted',
      targetId: id,
    });
  });
}

export async function getNextStepRecords(): Promise<NextStepRecord[]> {
  return db.nextStepRecords.toArray();
}

export async function saveNextStepRecord(
  record: Omit<NextStepRecord, 'updatedAt'>,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  await db.transaction('rw', db.nextStepRecords, db.auditLog, async () => {
    await db.nextStepRecords.put({ ...record, updatedAt });
    await db.auditLog.add({
      createdAt: updatedAt,
      action: 'next-step-updated',
      targetId: record.id,
    });
  });
}

export async function getProgressRecord(): Promise<ProgressRecord | undefined> {
  return db.progressRecords.get('primary');
}

export async function saveProgressRecord(
  record: Omit<ProgressRecord, 'id' | 'updatedAt'>,
): Promise<void> {
  const updatedAt = new Date().toISOString();
  await db.transaction('rw', db.progressRecords, db.auditLog, async () => {
    await db.progressRecords.put({ id: 'primary', ...record, updatedAt });
    await db.auditLog.add({
      createdAt: updatedAt,
      action: 'progress-updated',
      targetId: 'primary',
    });
  });
}

export async function getLocalDataSnapshot(): Promise<LocalDataSnapshot> {
  const [
    stopLossRecords,
    evidenceRecords,
    evidenceConsents,
    timelineEvents,
    transactions,
    nextStepRecords,
    progressRecords,
    auditLog,
  ] = await Promise.all([
    db.stopLossRecords.toArray(),
    db.evidenceRecords.toArray(),
    db.evidenceConsents.toArray(),
    db.timelineEvents.toArray(),
    db.transactions.toArray(),
    db.nextStepRecords.toArray(),
    db.progressRecords.toArray(),
    db.auditLog.toArray(),
  ]);
  return {
    stopLossRecords,
    evidenceRecords,
    evidenceConsents,
    timelineEvents,
    transactions,
    nextStepRecords,
    progressRecords,
    auditLog,
  };
}

const localDataTables = [
  db.stopLossRecords,
  db.evidenceRecords,
  db.evidenceFiles,
  db.evidenceConsents,
  db.timelineEvents,
  db.transactions,
  db.nextStepRecords,
  db.progressRecords,
  db.auditLog,
];

export async function deleteAllLocalData(): Promise<void> {
  await db.transaction('rw', localDataTables, async () => {
    await Promise.all(localDataTables.map((table) => table.clear()));
  });
}
