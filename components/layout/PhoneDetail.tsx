// Footer phone line. The captured site prints the template placeholder "[Insert Contact Number]"; it stays
// out of release builds (like the other missing company details next to it) until a real number is set in
// lib/site-config.ts - it is never turned into a clickable fake number. Listed as a launch blocker in
// docs/FXLYF-COMPLIANCE-MATRIX.md.
import { site } from '@/lib/site-config';
import Withheld from '@/components/release/Withheld';

export default function PhoneDetail({ className, labelClass, valueClass, label, placeholder }: { className?: string; labelClass?: string; valueClass?: string; label: string; placeholder: string }) {
  if (site.phone) {
    return (
      <div className={className}>
        <span className={labelClass}>{label}</span>
        <a className={valueClass} href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}>{site.phone}</a>
      </div>
    );
  }
  // no published number: the template placeholder is withheld from release builds (register A4)
  return (
    <Withheld id="A4">
      <div className={className}><span className={labelClass}>{label}</span><span className={valueClass}>{placeholder}</span></div>
    </Withheld>
  );
}
