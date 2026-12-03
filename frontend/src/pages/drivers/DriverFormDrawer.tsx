import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useEscapeKey } from '@/lib/useEscapeKey';
import { createDriver, updateDriver, type DriverDto } from '@/lib/drivers';
import { cn } from '@/lib/utils';

const driverSchema = z.object({
  fullName: z.string().trim().min(1, 'Driver name is required'),
  phone: z
    .string()
    .trim()
    .transform((val) => val.replace(/[\s-]+/g, '').replace(/^\+91/, ''))
    .refine((val) => /^\d{10}$/.test(val), 'Phone number must be exactly 10 digits'),
  licenseNumber: z.string().optional(),
  address: z.string().optional(),
  isActive: z.boolean(),
});

type DriverFormValues = z.infer<typeof driverSchema>;

interface DriverFormDrawerProps {
  open: boolean;
  driver?: DriverDto | null;
  onClose: () => void;
  onSaved: (saved: DriverDto) => void;
}

export function DriverFormDrawer({ open, driver, onClose, onSaved }: DriverFormDrawerProps) {
  const isEdit = Boolean(driver);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DriverFormValues>({
    resolver: zodResolver(driverSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      licenseNumber: '',
      address: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (driver) {
      const cleanPhone = (driver.phone ?? '').replace(/^\+91/, '');
      reset({
        fullName: driver.fullName,
        phone: cleanPhone,
        licenseNumber: driver.licenseNumber ?? '',
        address: driver.address ?? '',
        isActive: driver.isActive,
      });
    } else {
      reset({
        fullName: '',
        phone: '',
        licenseNumber: '',
        address: '',
        isActive: true,
      });
    }
  }, [open, driver, reset]);

  useEscapeKey(open && !isSubmitting, onClose);

  if (!open) return null;

  const isActive = watch('isActive');

  const onSubmit = async (values: DriverFormValues) => {
    setServerError(null);
    const payload = {
      fullName: values.fullName,
      phone: values.phone,
      licenseNumber: values.licenseNumber?.trim() || null,
      address: values.address?.trim() || null,
      isActive: values.isActive,
    };

    try {
      const saved =
        isEdit && driver
          ? await updateDriver(driver.id, payload)
          : await createDriver(payload);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors.length > 0) {
          for (const fe of err.fieldErrors) {
            setError(fe.field as keyof DriverFormValues, {
              type: 'server',
              message: fe.message,
            });
          }
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to save driver. Please try again.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="driver-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] bg-white rounded-[12px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 id="driver-drawer-title" className="text-xl font-semibold text-slate-900">
              {isEdit ? 'Edit Driver' : 'Add Driver'}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Enter driver details and statutory credentials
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
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-800 mb-1.5">
              Driver Name <span className="text-[#B91C1C]">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              placeholder="e.g. Ramesh Patil"
              {...register('fullName')}
              className={cn(
                'w-full min-h-[44px] px-3 rounded-[8px] border text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]',
                errors.fullName ? 'border-[#B91C1C]' : 'border-slate-300',
              )}
            />
            {errors.fullName && (
              <p className="mt-1.5 text-sm text-[#B91C1C]">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-800 mb-1.5">
              Phone Number <span className="text-[#B91C1C]">*</span>
            </label>
            <div
              className={cn(
                'flex items-center rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0F766E]',
                errors.phone ? 'border-[#B91C1C]' : 'border-slate-300',
              )}
            >
              <span className="px-3 py-2.5 bg-slate-100 text-sm font-semibold text-slate-700 border-r border-slate-200 select-none">
                +91
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                placeholder="9823011223"
                {...register('phone')}
                className="flex-1 min-h-[44px] px-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <p className="mt-1 text-xs text-[#0F766E]">
              Use phone number to tell apart drivers with the same name.
            </p>
            {errors.phone && (
              <p className="mt-1 text-sm text-[#B91C1C]">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="licenseNumber" className="text-sm font-medium text-slate-800">
                Licence Number
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="licenseNumber"
              type="text"
              placeholder="e.g. MH12 20180045123"
              {...register('licenseNumber')}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="address" className="text-sm font-medium text-slate-800">
                Residential Address
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <textarea
              id="address"
              rows={3}
              placeholder="Plot 42, Transport Nagar, Nigdi, Pune 411044"
              {...register('address')}
              className="w-full p-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">Employment Status</span>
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
              {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
