import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ApiError } from '@/lib/api';
import { useEscapeKey } from '@/lib/useEscapeKey';
import {
  createVehicle,
  updateVehicle,
  type CapacityUnit,
  type VehicleDto,
} from '@/lib/vehicles';
import { cn } from '@/lib/utils';

const CAPACITY_REQUIRED_TYPES = new Set(['Truck', 'Tanker', 'Mini truck', 'Trailer']);
const VEHICLE_TYPES = ['Truck', 'Tanker', 'Mini truck', 'Trailer', 'Container Truck', 'Tempo'];

const vehicleSchema = z
  .object({
    vehicleNumber: z.string().trim().min(1, 'Vehicle number is required'),
    vehicleType: z.string().trim().min(1, 'Vehicle type is required'),
    capacity: z.string().optional(),
    capacityUnit: z.enum(['TONS', 'KG']),
    makeModel: z.string().optional(),
    year: z.string().optional(),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const rawCap = data.capacity?.trim() ?? '';
    const requiresCap = CAPACITY_REQUIRED_TYPES.has(data.vehicleType);
    if (!rawCap) {
      if (requiresCap) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['capacity'],
          message: `Capacity is required for ${data.vehicleType}`,
        });
      }
      return;
    }
    const num = Number(rawCap);
    if (Number.isNaN(num) || num <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Enter a valid positive capacity',
      });
      return;
    }
    const tons = data.capacityUnit === 'KG' ? num / 1000 : num;
    if (tons < 0.1 || tons > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['capacity'],
        message: 'Capacity must be between 0.1 and 100.0 tons',
      });
    }
  });

type VehicleFormValues = z.infer<typeof vehicleSchema>;

interface VehicleFormDrawerProps {
  open: boolean;
  vehicle?: VehicleDto | null;
  onClose: () => void;
  onSaved: (saved: VehicleDto) => void;
}

export function VehicleFormDrawer({ open, vehicle, onClose, onSaved }: VehicleFormDrawerProps) {
  const isEdit = Boolean(vehicle);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      vehicleNumber: '',
      vehicleType: 'Truck',
      capacity: '',
      capacityUnit: 'TONS',
      makeModel: '',
      year: '',
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (vehicle) {
      reset({
        vehicleNumber: vehicle.displayNumber || vehicle.vehicleNumber,
        vehicleType: vehicle.vehicleType,
        capacity: vehicle.capacityTons != null ? String(vehicle.capacityTons) : '',
        capacityUnit: 'TONS',
        makeModel: vehicle.makeModel ?? '',
        year: vehicle.year != null ? String(vehicle.year) : '',
        isActive: vehicle.isActive,
      });
    } else {
      reset({
        vehicleNumber: '',
        vehicleType: 'Truck',
        capacity: '',
        capacityUnit: 'TONS',
        makeModel: '',
        year: '',
        isActive: true,
      });
    }
  }, [open, vehicle, reset]);

  useEscapeKey(open && !isSubmitting, onClose);

  if (!open) return null;

  const capacityUnit = watch('capacityUnit');
  const isActive = watch('isActive');
  const selectedType = watch('vehicleType');

  const onSubmit = async (values: VehicleFormValues) => {
    setServerError(null);
    const rawCap = values.capacity?.trim();
    const rawYear = values.year?.trim();
    const payload = {
      vehicleNumber: values.vehicleNumber,
      vehicleType: values.vehicleType,
      capacity: rawCap ? Number(rawCap) : null,
      capacityUnit: values.capacityUnit as CapacityUnit,
      makeModel: values.makeModel?.trim() || null,
      year: rawYear ? Number(rawYear) : null,
      isActive: values.isActive,
    };

    try {
      const saved = isEdit && vehicle
        ? await updateVehicle(vehicle.id, payload)
        : await createVehicle(payload);
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors.length > 0) {
          for (const fe of err.fieldErrors) {
            const fieldName = fe.field as keyof VehicleFormValues;
            setError(fieldName, { type: 'server', message: fe.message });
          }
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to save vehicle. Please try again.');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vehicle-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-xl max-h-[90vh] bg-white rounded-[12px] border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div>
            <h2 id="vehicle-drawer-title" className="text-xl font-semibold text-slate-900">
              {isEdit ? 'Edit Vehicle' : 'Add Vehicle'}
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Enter registration details to track compliance documents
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
              <label htmlFor="vehicleNumber" className="text-sm font-medium text-slate-800">
                Vehicle Number <span className="text-[#B91C1C]">*</span>
              </label>
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Indian RTO Format
              </span>
            </div>
            <div
              className={cn(
                'flex items-center rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0F766E]',
                errors.vehicleNumber ? 'border-[#B91C1C]' : 'border-slate-300',
              )}
            >
              <span className="px-3 py-2.5 bg-slate-100 text-xs font-bold text-slate-700 border-r border-slate-200 select-none">
                IND
              </span>
              <input
                id="vehicleNumber"
                type="text"
                placeholder="MH 12 AB 1234"
                {...register('vehicleNumber')}
                className="flex-1 min-h-[44px] px-3 text-base font-semibold tracking-wider text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            {errors.vehicleNumber && (
              <p className="mt-1.5 text-sm text-[#B91C1C] flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errors.vehicleNumber.message}</span>
              </p>
            )}
          </div>

          <div>
            <label htmlFor="vehicleType" className="block text-sm font-medium text-slate-800 mb-1.5">
              Vehicle Type <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="vehicleType"
              {...register('vehicleType')}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              {VEHICLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {errors.vehicleType && (
              <p className="mt-1.5 text-sm text-[#B91C1C]">{errors.vehicleType.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="makeModel" className="text-sm font-medium text-slate-800">
                Make &amp; Model
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="makeModel"
              type="text"
              placeholder="e.g. Tata LPT 1613 or BharatBenz 2823C"
              {...register('makeModel')}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="capacity" className="text-sm font-medium text-slate-800">
                Payload Capacity {CAPACITY_REQUIRED_TYPES.has(selectedType) && <span className="text-[#B91C1C]">*</span>}
              </label>
              <span className="text-xs text-slate-500">0.1 – 100.0 T</span>
            </div>
            <div
              className={cn(
                'flex items-center rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#0F766E]',
                errors.capacity ? 'border-[#B91C1C]' : 'border-slate-300',
              )}
            >
              <input
                id="capacity"
                type="number"
                step="any"
                placeholder={capacityUnit === 'KG' ? 'e.g. 9500' : 'e.g. 9.5'}
                {...register('capacity')}
                className="flex-1 min-h-[44px] px-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <div className="flex border-l border-slate-200 bg-slate-50 p-1 gap-1">
                {(['TONS', 'KG'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => setValue('capacityUnit', unit, { shouldValidate: true })}
                    className={cn(
                      'min-h-[36px] px-3 rounded-[6px] text-xs font-semibold transition-colors',
                      capacityUnit === unit
                        ? 'bg-[#1F4E79] text-white'
                        : 'text-slate-600 hover:bg-slate-200',
                    )}
                  >
                    {unit === 'TONS' ? 'T' : 'KG'}
                  </button>
                ))}
              </div>
            </div>
            {errors.capacity && (
              <p className="mt-1.5 text-sm text-[#B91C1C]">{errors.capacity.message}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="year" className="text-sm font-medium text-slate-800">
                Registration Year
              </label>
              <span className="text-xs text-slate-500">Optional</span>
            </div>
            <input
              id="year"
              type="number"
              placeholder="e.g. 2022"
              {...register('year')}
              className="w-full min-h-[44px] px-3 rounded-[8px] border border-slate-300 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800 mb-1.5">Vehicle Status</span>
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
              {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Save vehicle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
