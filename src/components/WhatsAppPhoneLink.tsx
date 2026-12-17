import React from 'react';
import { Phone, MessageCircle, AlertCircle } from 'lucide-react';
import { formatWhatsAppLink } from '../utils/formatters';

interface WhatsAppPhoneLinkProps {
  phone?: string | null;
  studentName?: string;
  compact?: boolean;
}

export const WhatsAppPhoneLink: React.FC<WhatsAppPhoneLinkProps> = ({
  phone,
  studentName,
  compact = false,
}) => {
  const wa = formatWhatsAppLink(phone);

  if (!wa.valid || !wa.url) {
    return (
      <span
        className="inline-flex items-center space-x-1 font-mono text-xs font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md cursor-not-allowed select-none"
        title={wa.error || 'Phone number missing or invalid — WhatsApp disabled'}
        aria-disabled="true"
      >
        <AlertCircle className="w-3 h-3 text-slate-400 shrink-0" />
        <span>{phone && phone.trim() ? `${phone} (Invalid)` : 'No valid phone'}</span>
      </span>
    );
  }

  return (
    <a
      href={wa.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      title={`Chat with ${studentName || 'student'} on WhatsApp (${wa.url})`}
      className={`inline-flex items-center space-x-1.5 font-mono text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 active:scale-98 border border-emerald-200 hover:border-emerald-300 rounded-md transition-all cursor-pointer group ${
        compact ? 'px-2 py-0.5' : 'px-2.5 py-1'
      }`}
    >
      <Phone className="w-3 h-3 text-emerald-600 shrink-0" />
      <span className="underline decoration-emerald-400/70 underline-offset-2 group-hover:decoration-emerald-700">
        {phone}
      </span>
      <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0 group-hover:scale-110 transition-transform" />
    </a>
  );
};
