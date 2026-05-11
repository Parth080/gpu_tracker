export const SERVICES = [
  { value: 'modal', label: 'Modal' },
  { value: 'vast', label: 'Vast.ai' },
  { value: 'runpod', label: 'Runpod' },
] as const;

export type ServiceValue = (typeof SERVICES)[number]['value'];

export const SERVICE_LABELS: Record<string, string> = Object.fromEntries(
  SERVICES.map((s) => [s.value, s.label])
);
