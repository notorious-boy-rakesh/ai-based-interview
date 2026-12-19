import { AssessmentBlueprint } from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import { getAllAptitudeAttempts } from './aptitudeService';
import {
  getActiveSession,
  getAssessmentsList,
  getCohortStudents,
  getEffectiveStudentIdentity,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  STORE_KEYS,
} from './platformStore';

export interface CreateAssessmentInput {
  title: string;
  description: string;
  moduleType: AssessmentBlueprint['moduleType'];
  category: string;
  durationMinutes: number;
  questionCount: number;
  maxMarks: number;
  negativeMarkingPerWrong: number;
  difficultyMix: { easy: number; medium: number; hard: number };
  questionIds?: string[];
  assignedScope: AssessmentBlueprint['assignedScope'];
  assignedIds: string[];
  availableFrom: string;
  deadline: string;
  status: AssessmentBlueprint['status'];
}

export const assessmentService = {
  async getAllForAdmin(): Promise<AssessmentBlueprint[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getAssessmentsList();
    });
  },

  async createAssessment(input: CreateAssessmentInput): Promise<AssessmentBlueprint> {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_assessments');
      const title = sanitizeText(input.title);
      if (title.length < 3) throw new Error('Assessment title must be at least 3 characters.');
      if (input.durationMinutes < 1 || input.questionCount < 1) {
        throw new Error('Duration and question count must be positive.');
      }

      const now = new Date().toISOString();
      const item: AssessmentBlueprint = {
        id: `asm-${Date.now()}`,
        title,
        description: sanitizeText(input.description),
        moduleType: input.moduleType,
        category: sanitizeText(input.category) || 'Quantitative Aptitude',
        durationMinutes: Number(input.durationMinutes),
        questionCount: Number(input.questionCount),
        maxMarks: Number(input.maxMarks) || Number(input.questionCount),
        negativeMarkingPerWrong: Number(input.negativeMarkingPerWrong) || 0,
        difficultyMix: input.difficultyMix,
        questionIds: input.questionIds || [],
        assignedScope: input.assignedScope,
        assignedIds: input.assignedIds,
        availableFrom: input.availableFrom || now,
        deadline: input.deadline || new Date(Date.now() + 14 * 86400000).toISOString(),
        status: input.status,
        version: 1,
        createdBy: session.user.fullName,
        createdAt: now,
        updatedAt: now,
      };

      storage.set(STORE_KEYS.assessments, [item, ...getAssessmentsList()]);
      recordAdminAudit({
        action: `Created Assessment (${item.status})`,
        targetType: 'assessment',
        targetId: item.id,
        details: `${item.title} (${item.assignedScope})`,
      });
      return item;
    });
  },

  async updateAssessment(
    id: string,
    updates: Partial<CreateAssessmentInput>
  ): Promise<AssessmentBlueprint> {
    return simulateRequest(() => {
      requireAdminPermission('manage_assessments');
      const list = getAssessmentsList();
      const existing = list.find((a) => a.id === id);
      if (!existing) throw new Error('Assessment blueprint not found.');

      const updated: AssessmentBlueprint = {
        ...existing,
        ...updates,
        title: sanitizeText(updates.title ?? existing.title),
        description: sanitizeText(updates.description ?? existing.description),
        version: existing.version + 1,
        updatedAt: new Date().toISOString(),
      };

      storage.set(
        STORE_KEYS.assessments,
        list.map((a) => (a.id === id ? updated : a))
      );
      recordAdminAudit({
        action: 'Updated Assessment Blueprint',
        targetType: 'assessment',
        targetId: id,
        previousValue: `${existing.title} v${existing.version} (${existing.status})`,
        updatedValue: `${updated.title} v${updated.version} (${updated.status})`,
        details: 'Historical attempts preserve their original snapshots.',
      });
      return updated;
    });
  },

  async setStatus(id: string, status: AssessmentBlueprint['status']): Promise<AssessmentBlueprint[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_assessments');
      const next = getAssessmentsList().map((a) =>
        a.id === id ? { ...a, status, updatedAt: new Date().toISOString() } : a
      );
      storage.set(STORE_KEYS.assessments, next);
      recordAdminAudit({
        action: `Assessment ${status}`,
        targetType: 'assessment',
        targetId: id,
        details: `Set status to ${status}`,
      });
      return next;
    });
  },

  async reopenAssessment(id: string, extraDays = 7): Promise<AssessmentBlueprint> {
    return simulateRequest(() => {
      requireAdminPermission('manage_assessments');
      const list = getAssessmentsList();
      const existing = list.find((a) => a.id === id);
      if (!existing) throw new Error('Assessment not found.');
      const newDeadline = new Date(Date.now() + extraDays * 86400000).toISOString();
      const updated: AssessmentBlueprint = {
        ...existing,
        status: 'Published',
        deadline: newDeadline,
        reopenUntil: newDeadline,
        updatedAt: new Date().toISOString(),
      };
      storage.set(
        STORE_KEYS.assessments,
        list.map((a) => (a.id === id ? updated : a))
      );
      recordAdminAudit({
        action: 'Reopened Assessment Window',
        targetType: 'assessment',
        targetId: id,
        details: `Extended deadline by ${extraDays} days for ${existing.title}.`,
      });
      return updated;
    });
  },

  async duplicateAssessment(id: string): Promise<AssessmentBlueprint> {
    return simulateRequest(() => {
      const session = getActiveSession();
      requireAdminPermission('manage_assessments');
      const list = getAssessmentsList();
      const src = list.find((a) => a.id === id);
      if (!src) throw new Error('Assessment not found.');
      const now = new Date().toISOString();
      const copy: AssessmentBlueprint = {
        ...src,
        id: `asm-${Date.now()}-copy`,
        title: `${src.title} (Copy)`,
        status: 'Draft',
        version: 1,
        createdBy: session?.user.fullName || src.createdBy,
        createdAt: now,
        updatedAt: now,
      };
      storage.set(STORE_KEYS.assessments, [copy, ...list]);
      recordAdminAudit({
        action: 'Duplicated Assessment',
        targetType: 'assessment',
        targetId: copy.id,
        details: `Duplicated from ${src.title}`,
      });
      return copy;
    });
  },

  async deleteAssessment(id: string): Promise<AssessmentBlueprint[]> {
    return simulateRequest(() => {
      requireAdminPermission('manage_assessments');
      const next = getAssessmentsList().filter((a) => a.id !== id);
      storage.set(STORE_KEYS.assessments, next);
      recordAdminAudit({
        action: 'Deleted Assessment Blueprint',
        targetType: 'assessment',
        targetId: id,
        details: `Removed blueprint ${id}`,
      });
      return next;
    });
  },

  async getParticipationForAssessment(assessmentId: string) {
    return simulateRequest(() => {
      requireAdminSession();
      const asm = getAssessmentsList().find((a) => a.id === assessmentId);
      const attempts = getAllAptitudeAttempts().filter(
        (att) => att.category === asm?.category || att.id.includes(assessmentId)
      );
      return { assessment: asm, attempts };
    });
  },

  async getAssignedForStudent(): Promise<AssessmentBlueprint[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const cohort = getCohortStudents().find((s) => s.id === student.id);
      const now = Date.now();
      return getAssessmentsList().filter((asm) => {
        if (asm.status !== 'Published') return false;
        if (new Date(asm.availableFrom).getTime() > now) return false;
        if (new Date(asm.deadline).getTime() < now && (!asm.reopenUntil || new Date(asm.reopenUntil).getTime() < now)) {
          return false;
        }
        if (asm.assignedScope === 'all') return true;
        if (asm.assignedScope === 'students') return asm.assignedIds.includes(student.id);
        if (asm.assignedScope === 'batch') return Boolean(cohort?.batchId && asm.assignedIds.includes(cohort.batchId));
        if (asm.assignedScope === 'group') {
          return Boolean(cohort?.groupIds?.some((gid) => asm.assignedIds.includes(gid)));
        }
        return false;
      });
    });
  },

  getBlueprintSync(assessmentId: string): AssessmentBlueprint | null {
    return getAssessmentsList().find((a) => a.id === assessmentId) || null;
  },
};
