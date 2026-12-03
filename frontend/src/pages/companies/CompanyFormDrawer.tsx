import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { createCompany, updateCompany, type CompanyDto } from '@/lib/companies';
import { cn } from '@/lib/utils';

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const companySchema = z.object({
  gstNumber: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => GSTIN_REGEX.test(v), 'Enter a valid 15-character GSTIN (e.g. 27AABCS1234A1Z5)'),
  name: z.string().trim().min(1, 'Company name is required'),
  contactName: z.string().optional(),
  phone: z
    .string()
    .optional()
    .transform((v) => (v ?? '').replace(/[\s-]+/g, '').replace(/^\+91/, ''))
    .refine((v) => v === '' || /^\d{10}$/.test(v), 'Phone number must be exactly 10 digits'),
  email: z
    .string()
    .optional()
    .refine((v) => !v || v.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), 'Enter a valid email address'),
  address: z.string().optional(),
  isActive: z.boolean(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

interface CompanyFormDrawerProps {
  open: boolean;
  company?: CompanyDto | null;
  onClose: () => void;
  onSaved: (saved: CompanyDto) => void;
}

export function CompanyFormDrawer({ open, company, onClose, onSaved }: CompanyFormDrawerProps) {
  const isEdit = Boolean(company);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      gstNumber: '',
      name: '',
      contactName: '',
      phone: '',
      email: '',
      address: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (company) {
      reset({
        gstNumber: company.gstNumber ?? '',
        name: company.name,
        contactName: company.contactName ?? '',
        phone: (company.phone ?? '').replace(/^\+91/, ''),
        email: company.email ?? '',
        address: company.address ?? '',
        isActive: company.isActive,
      });
    } else {
      reset({
        gstNumber: '',
        name: '',
        contactName: '',
        phone: '',
        email: '',
        address: '',
        isActive: true,
      });
    }
  }, [open, company, reset]);

  useEscapeKey(open && !isSubmitting, onClose);

  if (!open) return null;

  const gstValue = (watch('gstNumber') ?? '').trim().toUpperCase();
  const gstValid = GSTIN_REGEX.test(gstValue);
  const isActive = watch('isActive');

  const onSubmit = async (values: CompanyFormValues) => {
    setServerError(null);
    const payload = {
      name: values.name,
      gstNumber: values.gstNumber,
      contactName: values.contactName?.trim() || null,
      phone: values.phone?.trim() || null,
      email: values.email?.trim() || null,
      address: values.address?.trim() || null,
      isActive: values.isActive,
    };

    try {
      const saved =
        isEdit && company
          ? await updateCompany(company.id, payload)
          : await createCompany(payload);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors.length > 0) {
          for (const fe of err.fieldErrors) {
            setError(fe.field as keyof CompanyFormValues, {
              type: 'server',
              message: fe.message,
            });
          }
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to save company. Please try again.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] bg-white rounded-[12px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 id="company-drawer-title" className="text-xl font-semibold text-slate-900">
              {isEdit ? 'Edit Company' : 'Add Company'}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Enter company details, GST credentials, and primary contact
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-[8px] text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {serverError && (
            <div className="p-3 rounded-[8px] bg-red-50 border border-red-200 text-sm text-[#B91C1C] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="gstNumber" className="text-sm font-medium text-slate-800">
                GSTIN / GST Number <span className="text-[#B91C1C]">*</span>
              </label>
              <span className="text-xs text-slate-500">15 characters</span>
            </div>
            <div className="relative">
              <input
                id="gstNumber"
                type="text"
                maxLength={15}
                placeholder="27AABCS1234A1Z5"
                {...register('gstNumber')}
                className={cn(
                  'w-full min-h-[44px] px-3 pr-24 rounded-[8px] border text-base font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]',
                  errors.gstNumber ? 'border-[#B91C1C]' : 'border-slate-300',
                )}
              />
              {gstValid && (
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-[#15803D] text-xs font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Valid</span>
                </span>
              )}
            </div>
            {errors.gstNumber && (
              <p className="mt-1.5 text-sm text-[#B91C1C]">{errors.gstNumber.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-800 mb-1.5">
              Company Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="name"
              type="text"
              placeholder="e.g. Sai Logistics Pvt Ltd"
              {...register('name')}
              className={cn(
                'w-full min-h-[44px] px-3 rounded-[8px] border text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]',
                errors.name ? 'border-[#B91C1C]' : 'border-slate-300',
              )}
            />
            {errors.name && <p className="mt-1.5 text-sm text-[#B91C1C]">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contactName" className="block text-sm font-medium text-slate-800 mb-1.5">
                Contact Person
              </label>
              <input
                id="contactName"
                type="text"
                placeholder="e.g. Rajesh Sharma"
                {...register('contactName')}
                className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div>
              <label htmlFor="companyPhone" className="block text-sm font-medium text-slate-800 mb-1.5">
                Phone Number
              </label>
              <div
                className={cn(
                  'flex items-center rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0F766E]',
                  errors.phone ? 'border-[#B91C1C]' : 'border-slate-300',
                )}
              >
                <span className="px-2.5 py-2.5 bg-slate-100 text-xs font-semibold text-slate-700 border-r border-slate-200 select-none">
                  +91
                </span>
                <input
                  id="companyPhone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="9822144552"
                  {...register('phone')}
                  className="flex-1 min-h-[44px] px-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-sm text-[#B91C1C]">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-800 mb-1.5">
              Email
            </label>
            <input
              id="email"
              type="email"
              placeholder="rajesh@sailogistics.in"
              {...register('email')}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
            {errors.email && <p className="mt-1 text-sm text-[#B91C1C]">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="companyAddress" className="block text-sm font-medium text-slate-800 mb-1.5">
              Registered Address
            </label>
            <textarea
              id="companyAddress"
              rows={3}
              placeholder="Plot B-14, MIDC Bhosari, Industrial Estate, Pune, Maharashtra 411026"
              {...register('address')}
              className="w-full p-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">Company Status</span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-[8px] bg-slate-100">
              <button
                type="button"
                onClick={() => setValue('isActive', true)}
                className={cn(
                  'min-h-[44px] rounded-[6px] text-sm font-medium transition-colors',
                  isActive ? 'bg-white text-[#15803D] shadow-sm font-semibold' : 'text-slate-600',
                )}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setValue('isActive', false)}
                className={cn(
                  'min-h-[44px] rounded-[6px] text-sm font-medium transition-colors',
                  !isActive ? 'bg-white text-slate-900 shadow-sm font-semibold' : 'text-slate-600',
                )}
              >
                Inactive
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-[8px] border border-slate-300 bg-white text-slate-700 font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 rounded-[8px] bg-[#1F4E79] text-white font-semibold hover:bg-[#184066] disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save company'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
