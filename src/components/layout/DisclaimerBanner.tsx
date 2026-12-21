import { Info } from 'lucide-react';
import { REPORT_METADATA } from '../../data/wellbeingEvidence';

interface DisclaimerBannerProps {
  variant?: 'compact' | 'detailed';
}

export function DisclaimerBanner({ variant = 'compact' }: DisclaimerBannerProps) {
  return (
    <aside
      role="note"
      aria-label="Avís informatiu sobre salut"
      className="flex items-start gap-3 rounded-2xl border border-[#E5DFD3] bg-[#F5F1E8] px-4 py-3 text-sm leading-relaxed text-[#3E4A45]"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A5C4F]" aria-hidden="true" />
      <p>
        {variant === 'detailed'
          ? REPORT_METADATA.disclaimerLong
          : REPORT_METADATA.disclaimerShort}
      </p>
    </aside>
  );
}
