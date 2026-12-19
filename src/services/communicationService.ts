import {
  ActivityClassification,
  AdminResponse,
  CommunicationMessage,
  CommunicationType,
  StudentActivity,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getActivitiesList,
  getAdminResponsesList,
  getCohortStudents,
  getCommunicationMessages,
  getEffectiveStudentIdentity,
  logStudentActivity,
  recordAdminAudit,
  requireAdminSession,
  requireSession,
  STORE_KEYS,
} from './platformStore';

export const communicationService = {
  async getStudentInbox(): Promise<{
    messages: CommunicationMessage[];
    unreadCount: number;
    responses: AdminResponse[];
  }> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const all = getCommunicationMessages();
      const visible = all.filter(
        (m) =>
          m.recipientId === student.id ||
          m.recipientId === 'all_students' ||
          m.senderId === student.id
      );
      const unreadCount = visible.filter(
        (m) => m.senderId !== student.id && !m.readBy.includes(student.id)
      ).length;
      const responses = getAdminResponsesList().filter((r) => r.studentId === student.id);
      return { messages: visible, unreadCount, responses };
    });
  },

  async markAsRead(messageId: string): Promise<void> {
    return simulateRequest(() => {
      const session = requireSession();
      const uid = session.user.id;
      const list = getCommunicationMessages();
      const next = list.map((m) =>
        m.id === messageId && !m.readBy.includes(uid)
          ? { ...m, readBy: [...m.readBy, uid] }
          : m
      );
      storage.set(STORE_KEYS.messages, next);
    }, { delayMs: 80 });
  },

  async markAllReadForStudent(): Promise<void> {
    return simulateRequest(() => {
      const session = requireSession();
      const uid = session.user.id;
      const list = getCommunicationMessages();
      const next = list.map((m) =>
        (m.recipientId === uid || m.recipientId === 'all_students') && !m.readBy.includes(uid)
          ? { ...m, readBy: [...m.readBy, uid] }
          : m
      );
      storage.set(STORE_KEYS.messages, next);
    }, { delayMs: 80 });
  },

  async sendStudentRequest(payload: { title: string; message: string }): Promise<CommunicationMessage> {
    return simulateRequest(() => {
      const session = requireSession();
      const title = sanitizeText(payload.title);
      const message = sanitizeText(payload.message);
      if (title.length < 3 || message.length < 6) {
        throw new Error('Provide a clear subject and message (at least 6 characters).');
      }

      const entry: CommunicationMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderId: session.user.id,
        senderName: session.user.fullName,
        senderRole: 'student',
        recipientId: 'admin',
        recipientName: 'Placement Administration',
        type: 'student_request',
        title,
        message,
        resourceType: 'support',
        classification: 'Action Required',
        actionRequired: true,
        readBy: [session.user.id],
        deliveryStatus: 'Delivered',
        requestStatus: 'Open',
        createdAt: new Date().toISOString(),
      };
      entry.resourceId = entry.id;

      const list = getCommunicationMessages();
      storage.set(STORE_KEYS.messages, [entry, ...list]);

      logStudentActivity({
        studentId: session.user.id,
        studentName: session.user.fullName,
        activityType: 'support_request_sent',
        module: 'Communication',
        description: `Submitted request: ${title}`,
        resourceId: entry.id,
        resourceType: 'support',
        status: 'Open',
        classification: 'Action Required',
      });

      return entry;
    });
  },

  async getAdminCommunicationCenter(): Promise<{
    messages: CommunicationMessage[];
    responses: AdminResponse[];
    unreadStudentRequests: number;
  }> {
    return simulateRequest(() => {
      const session = requireAdminSession();
      const messages = getCommunicationMessages();
      const responses = getAdminResponsesList();
      const unreadStudentRequests = messages.filter(
        (m) => m.recipientId === 'admin' && !m.readBy.includes(session.user.id)
      ).length;
      return { messages, responses, unreadStudentRequests };
    });
  },

  async dispatchAdminMessage(payload: {
    recipientId: string; // studentId or 'all_students'
    type: CommunicationType;
    title: string;
    message: string;
    resourceType?: StudentActivity['resourceType'];
    resourceId?: string;
    activityId?: string;
    classification?: ActivityClassification;
    actionRequired?: boolean;
    replyToRequestId?: string;
  }): Promise<CommunicationMessage> {
    return simulateRequest(() => {
      const session = requireAdminSession();
      const title = sanitizeText(payload.title);
      const message = sanitizeText(payload.message);
      if (title.length < 3 || message.length < 4) {
        throw new Error('Title and message content are required.');
      }

      const students = getCohortStudents();
      const targetStudent =
        payload.recipientId === 'all_students'
          ? null
          : students.find((s) => s.id === payload.recipientId);

      const entry: CommunicationMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        senderId: session.user.id,
        senderName: session.user.fullName,
        senderRole: 'admin',
        recipientId: payload.recipientId,
        recipientName: payload.recipientId === 'all_students' ? 'All Students' : targetStudent?.fullName || 'Student',
        type: payload.type,
        title,
        message,
        resourceType: payload.resourceType,
        resourceId: payload.resourceId,
        classification: payload.classification || 'Feedback Available',
        actionRequired: Boolean(payload.actionRequired),
        readBy: [session.user.id],
        deliveryStatus: 'Delivered',
        createdAt: new Date().toISOString(),
      };

      const existing = getCommunicationMessages().map((m) =>
        payload.replyToRequestId && m.id === payload.replyToRequestId
          ? { ...m, requestStatus: 'Replied' as const, readBy: [...new Set([...m.readBy, session.user.id])] }
          : m
      );
      storage.set(STORE_KEYS.messages, [entry, ...existing]);

      if (payload.recipientId !== 'all_students') {
        const resp: AdminResponse = {
          id: `resp-${Date.now()}`,
          studentId: payload.recipientId,
          activityId: payload.activityId,
          resourceType: payload.resourceType,
          resourceId: payload.resourceId,
          adminId: session.user.id,
          adminName: session.user.fullName,
          responseType: payload.classification || 'Feedback Available',
          message,
          status: 'Sent',
          createdAt: entry.createdAt,
        };
        storage.set(STORE_KEYS.responses, [resp, ...getAdminResponsesList()]);
      }

      if (payload.activityId) {
        const updatedActivities = getActivitiesList().map((a) =>
          a.id === payload.activityId
            ? {
                ...a,
                status: 'Feedback Sent',
                classification: 'Feedback Available' as const,
              }
            : a
        );
        storage.set(STORE_KEYS.activities, updatedActivities);
      }

      recordAdminAudit({
        action:
          payload.recipientId === 'all_students'
            ? 'Broadcast Announcement'
            : `Sent ${payload.type.replace('_', ' ')} to ${entry.recipientName}`,
        targetType: 'communication',
        targetId: entry.id,
        details: title,
      });

      return entry;
    });
  },
};
