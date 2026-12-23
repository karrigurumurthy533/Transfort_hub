
import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  UserPlus,
  UserRound,
  Phone,
  MapPin,
  ShieldCheck,
  CreditCard,
  UploadCloud,
  FileCheck2,
  X,
  Loader2,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import type { RootState } from '../store/store';

export type ManagerRole = 'project_manager' | 'unit_manager';

type CreateManagerPageProps = {
  role: ManagerRole;
  onBack: () => void;
  onCreated: () => void;
};

type ManagerForm = {
  full_name: string;
  email: string;
  mobile_number: string;
  gender: '' | 'male' | 'female' | 'other';
  full_address: string;
};

const EMPTY_FORM: ManagerForm = {
  full_name: '',
  email: '',
  mobile_number: '',
  gender: '',
  full_address: '',
};

export function CreateManagerPage({
  role,
  onBack,
  onCreated,
}: CreateManagerPageProps) {
  const { accessToken } = useSelector((state: RootState) => state.auth);

  const [form, setForm] = useState<ManagerForm>(EMPTY_FORM);
  const [aadhaar, setAadhaar] = useState<File | null>(null);
  const [pan, setPan] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const roleName =
    role === 'project_manager' ? 'Project Manager' : 'Unit Manager';

  const apiBase = (
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:8000/api/v1'
  ).replace(/\/$/, '');

  const inputClass =
    'mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 outline-none transition-all placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

  const labelClass = 'block text-[13px] font-semibold text-slate-700';

  function updateField<Key extends keyof ManagerForm>(
    key: Key,
    value: ManagerForm[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function validateFile(file: File): boolean {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
    ];

    if (!allowedTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, or PDF files are allowed.');
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must not exceed 5 MB.');
      return false;
    }

    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!accessToken) {
      toast.error('Your session has expired. Sign in again.');
      return;
    }

    setSubmitting(true);

    const body = new FormData();

    body.set('full_name', form.full_name.trim());
    body.set('email', form.email.trim());

    if (form.mobile_number.trim()) {
      body.set('mobile_number', form.mobile_number.trim());
    }

    if (form.gender) {
      body.set('gender', form.gender);
    }

    if (form.full_address.trim()) {
      body.set('full_address', form.full_address.trim());
    }

    if (aadhaar) {
      body.append('aadhaar', aadhaar);
    }

    if (pan) {
      body.append('pan', pan);
    }

    try {
      const endpoint =
        role === 'project_manager'
          ? '/user/createProjectManagers'
          : '/user/createUnitManagers';

      const response = await fetch(`${apiBase}${endpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body,
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          payload.error?.message ||
            payload.message ||
            `${roleName} could not be created`,
        );
      }

      toast.success(
        payload.message ||
          `${roleName} created. Login details were sent by email.`,
      );

      onCreated();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `${roleName} could not be created`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  function renderUpload(
    title: string,
    description: string,
    file: File | null,
    setFile: (file: File | null) => void,
    inputId: string,
  ) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
              <CreditCard size={17} />
            </span>

            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800">
                {title}
              </p>
              <p className="text-[11px] text-slate-500">
                {description}
              </p>
            </div>
          </div>

          {file && (
            <FileCheck2
              size={18}
              className="shrink-0 text-emerald-600"
            />
          )}
        </div>

        {file ? (
          <div className="flex min-w-0 items-center gap-2 rounded-lg bg-emerald-50 p-3">
            <FileCheck2
              size={17}
              className="shrink-0 text-emerald-600"
            />

            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-emerald-800">
              {file.name}
            </span>

            <button
              type="button"
              onClick={() => setFile(null)}
              className="grid size-7 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-white hover:text-rose-600"
              aria-label={`Remove ${title}`}
            >
              <X size={15} />
            </button>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-5 text-center transition hover:border-blue-400 hover:bg-blue-50/50"
          >
            <UploadCloud
              size={23}
              className="mb-2 text-blue-600"
            />

            <span className="text-xs font-bold text-slate-700">
              Click to upload
            </span>

            <span className="mt-1 text-[10px] text-slate-400">
              JPG, PNG or PDF · Max 5 MB
            </span>

            <input
              id={inputId}
              type="file"
              className="hidden"
              accept="image/jpeg,image/png,application/pdf"
              onChange={(event) => {
                const selected = event.target.files?.[0];

                if (selected && validateFile(selected)) {
                  setFile(selected);
                }

                event.target.value = '';
              }}
            />
          </label>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8">
      {/* Back Navigation */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 rounded-lg text-sm font-semibold text-slate-500 transition hover:text-blue-700"
      >
        <ArrowLeft size={17} />
        Back to{' '}
        {role === 'project_manager'
          ? 'Project Managers'
          : 'Unit Managers'}
      </button>

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
            <UserPlus size={23} />
          </div>

          <div>
            <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
              Team Management
            </p>

            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Add {roleName}
            </h1>

            <p className="mt-1 text-xs text-slate-500">
              Create a manager profile and configure account details.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-3.5 py-2.5">
          <ShieldCheck size={18} className="text-emerald-600" />

          <span className="text-xs font-semibold text-emerald-800">
            Secure account creation
          </span>
        </div>
      </div>

      <form onSubmit={submit}>
        {/* Main Two Column Layout */}
        <div className="grid items-stretch gap-5 lg:grid-cols-12">

          {/* LEFT SIDE - Personal Information */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div className="grid size-9 place-items-center rounded-lg bg-blue-50 text-blue-700">
                <UserRound size={18} />
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-slate-800">
                  Personal Information
                </h2>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  Enter the manager's basic information.
                </p>
              </div>
            </div>

            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              {/* Full Name */}
              <label className={labelClass}>
                Full Name <span className="text-rose-500">*</span>

                <input
                  className={inputClass}
                  required
                  maxLength={160}
                  autoComplete="name"
                  value={form.full_name}
                  onChange={(event) =>
                    updateField('full_name', event.target.value)
                  }
                  placeholder="Enter full name"
                />
              </label>

              {/* Email */}
              <label className={labelClass}>
                Email Address <span className="text-rose-500">*</span>

                <input
                  className={inputClass}
                  required
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) =>
                    updateField('email', event.target.value)
                  }
                  placeholder="manager@example.com"
                />
              </label>

              {/* Mobile */}
              <label className={labelClass}>
                Mobile Number

                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    className={`${inputClass} pl-10`}
                    type="tel"
                    maxLength={32}
                    autoComplete="tel"
                    value={form.mobile_number}
                    onChange={(event) =>
                      updateField('mobile_number', event.target.value)
                    }
                    placeholder="Enter mobile number"
                  />
                </div>
              </label>

              {/* Gender */}
              <label className={labelClass}>
                Gender

                <select
                  className={inputClass}
                  value={form.gender}
                  onChange={(event) =>
                    updateField(
                      'gender',
                      event.target.value as ManagerForm['gender'],
                    )
                  }
                >
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                </select>
              </label>

              {/* Address */}
              <label className={`${labelClass} sm:col-span-2`}>
                Full Address

                <div className="relative">
                  <MapPin
                    size={16}
                    className="absolute left-3.5 top-4 text-slate-400"
                  />

                  <textarea
                    className={`${inputClass} min-h-28 resize-y py-3 pl-10`}
                    maxLength={2000}
                    value={form.full_address}
                    onChange={(event) =>
                      updateField('full_address', event.target.value)
                    }
                    placeholder="Enter complete address"
                  />
                </div>
              </label>
            </div>
          </section>

          {/* RIGHT SIDE - Identity Documents */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-700">
                <CreditCard size={18} />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-slate-800">
                  Identity Documents
                </h2>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  Upload identity proofs.
                </p>
              </div>

              <span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                Optional
              </span>
            </div>

            <div className="flex flex-col gap-4 p-4">
              {/* Aadhaar Upload - First */}
              {renderUpload(
                'Aadhaar Card',
                'Government identity document',
                aadhaar,
                setAadhaar,
                'aadhaar-upload',
              )}

              {/* PAN Upload - Below Aadhaar */}
              {renderUpload(
                'PAN Card',
                'Tax identification document',
                pan,
                setPan,
                'pan-upload',
              )}
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="h-11 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-7 text-sm font-bold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Creating Account...
              </>
            ) : (
              <>
                <UserPlus size={17} />
                Create {roleName}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

