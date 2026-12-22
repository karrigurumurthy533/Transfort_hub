import { toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';

export type DriverIssueAttachment = { uri: string; name: string; mimeType: string };

export type CreateDriverIssueInput = {
  issueType: string;
  note: string;
  audio?: DriverIssueAttachment;
  orderId?: string;
};

export async function createDriverIssue(input: CreateDriverIssueInput): Promise<void> {
  const form = new FormData();
  form.append('request_type', 'ISSUE');
  form.append('reason', input.note.trim() || `Voice note for ${input.issueType}`);
  form.append('description', `Support topic: ${input.issueType}${input.note.trim() ? `\n${input.note.trim()}` : ''}`);
  form.append('category', input.issueType === 'App support' ? 'app_problem' : input.issueType === 'Orders & delivery' ? 'order_mismatch' : 'other');
  form.append('severity', 'MEDIUM');
  if (input.orderId) form.append('orderId', input.orderId);
  if (input.audio) {
    form.append('attachment', {
      uri: input.audio.uri,
      name: input.audio.name,
      type: input.audio.mimeType,
    } as unknown as Blob);
  }

  try {
    await apiClient.post(API_ENDPOINTS.driverCreateRequest, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error);
  }
}
