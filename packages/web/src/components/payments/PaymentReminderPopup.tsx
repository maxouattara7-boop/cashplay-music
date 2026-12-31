'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, ShoppingBag, X } from 'lucide-react';
import { PurchaseTarget } from './PurchaseModal';
import { apiFetch } from '../../lib/api';
import { useLanguage } from '../../context/LanguageContext';

const STORAGE_KEY = 'cashplay_abandoned_payments';

export interface AbandonedPaymentEntry {
  target: PurchaseTarget;
  abandonedAt: number;
  sentMilestones: Array<'30s' | '24h' | '72h'>;
}

export function recordAbandonedPayment(target: PurchaseTarget) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list: AbandonedPaymentEntry[] = raw ? JSON.parse(raw) : [];
    const filtered = list.filter((item) => item.target?.id !== target.id);
    filtered.unshift({
      target,
      abandonedAt: Date.now(),
      sentMilestones: [],
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered.slice(0, 10)));
  } catch {
    // Ignore storage errors
  }
}

export function clearAbandonedPayment(targetId: string) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const list: AbandonedPaymentEntry[] = JSON.parse(raw);
    const filtered = list.filter((item) => item.target?.id !== targetId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage errors
  }
}

interface PaymentReminderPopupProps {
  authToken?: string | null;
  purchasedTrackIds?: string[];
  onBuyTarget: (target: PurchaseTarget) => void;
}

const MILESTONES: Array<{ key: '30s' | '24h' | '72h'; delayMs: number; label: string }> = [
  { key: '30s', delayMs: 30 * 1000, label: 'Rappel rapide' },
  { key: '24h', delayMs: 24 * 60 * 60 * 1000, label: 'Rappel 24h' },
  { key: '72h', delayMs: 72 * 60 * 60 * 1000, label: 'Dernier rappel 72h' },
];

export const PaymentReminderPopup: React.FC<PaymentReminderPopupProps> = ({
  authToken,
  purchasedTrackIds = [],
  onBuyTarget,
}) => {
  const { t } = useLanguage();
  const [activeReminder, setActiveReminder] = useState<{
    entry: AbandonedPaymentEntry;
    label: string;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkReminders = () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const list: AbandonedPaymentEntry[] = JSON.parse(raw);
        if (!Array.isArray(list) || list.length === 0) return;

        const now = Date.now();
        let updated = false;
        const cleaned = list.filter((item) => !purchasedTrackIds.includes(item.target?.id));
        if (cleaned.length !== list.length) updated = true;

        for (const item of cleaned) {
          const elapsed = now - item.abandonedAt;
          for (const m of MILESTONES) {
            if (elapsed >= m.delayMs && !item.sentMilestones.includes(m.key)) {
              item.sentMilestones.push(m.key);
              updated = true;
              setActiveReminder({ entry: item, label: m.label });

              if (authToken) {
                apiFetch('/api/v1/notifications/self', {
                  method: 'POST',
                  token: authToken,
                  body: JSON.stringify({
                    title: `${m.label} : Finalisez votre achat`,
                    message: `« ${item.target.title} » est toujours disponible sur CashPlay Music (${item.target.priceXOF} F CFA).`,
                    type: 'PAYMENT_REMINDER',
                    linkUrl: `/?track=${encodeURIComponent(item.target.id)}`,
                  }),
                }).catch(() => null);
              }
              break;
            }
          }
          if (updated) break;
        }

        if (updated) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
        }
      } catch {
        // Ignore parse error
      }
    };

    checkReminders();
    const interval = setInterval(checkReminders, 5000);
    return () => clearInterval(interval);
  }, [authToken, purchasedTrackIds]);

  if (!activeReminder) return null;

  return (
    <div className="fixed bottom-24 right-4 z-50 w-80 max-w-[92vw] rounded-2xl border border-[#008A3B]/50 bg-zinc-950 p-4 shadow-2xl">
      <button
        type="button"
        onClick={() => setActiveReminder(null)}
        className="absolute right-3 top-3 text-gray-400 hover:text-white"
        aria-label={t('Fermer', 'Close')}
      >
        <X className="h-4 w-4" />
      </button>

      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-[#008A3B]/20 text-[#00D05B]">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#00D05B]">
            {activeReminder.label}
          </span>
          <h4 className="text-sm font-black text-white truncate mt-0.5">
            {activeReminder.entry.target.title}
          </h4>
          <p className="mt-1 text-xs text-gray-300 leading-snug">
            {t('La chanson que vous vouliez acheter est toujours disponible', 'The song you wanted to buy is still available')} ({activeReminder.entry.target.priceXOF} F CFA).
          </p>
          <button
            type="button"
            onClick={() => {
              const target = activeReminder.entry.target;
              setActiveReminder(null);
              onBuyTarget(target);
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#008A3B] py-2 text-xs font-bold text-white hover:bg-[#006B2E] transition"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{t('Acheter maintenant', 'Buy now')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
