import { ApiError, toApiError } from '@/core/api/api-error';
import { apiClient } from '@/core/api/api-client';
import { API_ENDPOINTS } from '@/core/api/endpoints';
import { env } from '@/core/config/env';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { RegistrationDraft, RegistrationFile } from './registration-context';

function toIsoDate(value: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) throw new ApiError('Select a valid date of birth before submitting.');
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function mimeTypeFor(file: RegistrationFile): string {
  if (file.mimeType) return file.mimeType;
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'pdf') return 'application/pdf';
  if (extension === 'png') return 'image/png';
  if (extension === 'heic' || extension === 'heif') return 'image/jpeg';
  return 'image/jpeg';
}

async function prepareUploadFile(file: RegistrationFile, maxDimension: number): Promise<RegistrationFile> {
  // Keep document photos readable while reducing the bytes sent over mobile data.
  if (mimeTypeFor(file) === 'application/pdf') return file;
  try {
    const image = await ImageManipulator.manipulate(file.uri)
      .resize({ width: maxDimension })
      .renderAsync();
    const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.78 });
    return { ...file, uri: result.uri, name: file.name.replace(/\.[^.]+$/, '.jpg'), mimeType: 'image/jpeg' };
  } catch {
    // Preserve registration ability if local image processing is unavailable.
    return file;
  }
}

function appendFile(form: FormData, field: string, file: RegistrationFile): void {
  form.append(field, {
    uri: file.uri,
    name: file.name || `${field}.jpg`,
    type: mimeTypeFor(file),
  } as unknown as Blob);
}

export async function submitDriverRegistration(
  draft: RegistrationDraft,
  tcaccept: boolean,
  signatureText: string,
  signatureSvg: string,
): Promise<void> {
  if (!env.apiBaseUrl) {
    throw new ApiError('Set EXPO_PUBLIC_API_URL to your running server address and restart Expo.');
  }
  if (!draft.photoUri || !draft.aadhaar || !draft.pan) {
    throw new ApiError('Add your profile photo, Aadhaar and PAN before submitting.');
  }

  const [profilePhoto, aadhaar, pan] = await Promise.all([
    prepareUploadFile({
      name: draft.photoUri.split('/').pop()?.split('?')[0] || 'profile-photo.jpg',
      uri: draft.photoUri,
      mimeType: 'image/jpeg',
    }, 1280),
    prepareUploadFile(draft.aadhaar, 2000),
    prepareUploadFile(draft.pan, 2000),
  ]);

  const form = new FormData();
  form.append('full_name', draft.fullName.trim());
  form.append('email', draft.email.trim().toLowerCase());
  form.append('mobile_number', draft.mobile.replace(/\D/g, ''));
  form.append('gender', draft.gender.toLowerCase());
  form.append('date_of_birth', toIsoDate(draft.dateOfBirth));
  form.append('full_address', draft.address.trim());
  form.append('tcaccept', String(tcaccept));
  form.append('account_holder', draft.accountHolder.trim());
  form.append('account_number', draft.accountNumber.replace(/[\s-]/g, ''));
  form.append('ifsc_code', draft.ifsc.trim().toUpperCase());
  form.append('bank_name', draft.bankName.trim());
  if (draft.branch.trim()) form.append('bank_branch', draft.branch.trim());
  if (signatureText.trim()) form.append('signature_text', signatureText.trim());
  if (signatureSvg) form.append('signature_svg', signatureSvg);

  appendFile(form, 'profile_photo', profilePhoto);
  appendFile(form, 'aadhaar', aadhaar);
  appendFile(form, 'pan', pan);

  try {
    await apiClient.post(API_ENDPOINTS.driverRegister, form, {
      timeout: 60_000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error);
  }
}
