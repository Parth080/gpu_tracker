'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2, Play } from 'lucide-react';
import { SERVICES } from '@/lib/constants';
import type { CreateInstanceInput } from '@/lib/validators';

const inputCls =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 dark:placeholder:text-zinc-600 dark:focus:border-zinc-600 dark:focus:ring-zinc-800';

export function CreateInstanceForm({
  onSubmit,
}: {
  onSubmit: (input: CreateInstanceInput) => Promise<boolean>;
}) {
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [service, setService] = useState<string>(SERVICES[0].value);
  const [gpuType, setGpuType] = useState<string>('');
  const [gpuCount, setGpuCount] = useState<number>(1);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }
    if (!gpuType.trim()) {
      toast.error('GPU type is required');
      return;
    }
    startTransition(async () => {
      const ok = await onSubmit({ name, description, service, gpuType, gpuCount });
      if (ok) {
        setName('');
        setDescription('');
        setGpuType('');
        setGpuCount(1);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="grid gap-4 sm:grid-cols-6">
        <div className="flex flex-col gap-1.5 sm:col-span-6">
          <label htmlFor="instance-name" className="text-sm font-medium">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            id="instance-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
            required
            disabled={pending}
            placeholder="e.g. llama-finetune-run-3"
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-6">
          <label htmlFor="instance-description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="instance-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={500}
            disabled={pending}
            placeholder="Short note about what you're running"
            rows={2}
            className={`${inputCls} resize-none`}
          />
          <div className="text-right text-xs text-zinc-400">{description.length}/500</div>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="instance-service" className="text-sm font-medium">
            Service
          </label>
          <select
            id="instance-service"
            value={service}
            onChange={(e) => setService(e.target.value)}
            disabled={pending}
            className={inputCls}
          >
            {SERVICES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-3">
          <label htmlFor="instance-gpu" className="text-sm font-medium">
            GPU type <span className="text-red-500">*</span>
          </label>
          <input
            id="instance-gpu"
            type="text"
            value={gpuType}
            onChange={(e) => setGpuType(e.target.value)}
            maxLength={60}
            required
            disabled={pending}
            placeholder="e.g. H100 80GB, A100, RTX 4090"
            className={inputCls}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-1">
          <label htmlFor="instance-gpu-count" className="text-sm font-medium">
            Qty <span className="text-red-500">*</span>
          </label>
          <input
            id="instance-gpu-count"
            type="number"
            min={1}
            max={64}
            step={1}
            value={gpuCount}
            onChange={(e) => {
              const n = parseInt(e.target.value, 10);
              setGpuCount(Number.isFinite(n) && n > 0 ? n : 1);
            }}
            required
            disabled={pending}
            className={inputCls}
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-400 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 dark:focus:ring-zinc-600 dark:focus:ring-offset-zinc-900"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {pending ? 'Starting...' : 'Start instance'}
        </button>
      </div>
    </form>
  );
}
