'use client'

import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/utils/date'
import { UsageHistory } from '@/types/benefit/benefit.type'
import { CheckCircle, ChevronRight, Clock, History, Loader2, RefreshCw, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export interface Participant {
  fullname: string
  email: string
  phone?: string
}

export interface HistoryEvent {
  event_detail?: { id_event: string; event_name: string; date_start: string }
  registered_user_list?: Participant[]
}

const getEvents = (history: UsageHistory) =>
  (Array.isArray(history.event) ? history.event : []) as unknown as HistoryEvent[]

export const getHistoryEvent = (history: UsageHistory): HistoryEvent | null =>
  getEvents(history)[0] ?? null

export const getParticipants = (history: UsageHistory): Participant[] =>
  getEvents(history).flatMap((e) => e.registered_user_list ?? [])

export const formatDescription = (text?: string | null) =>
  (text ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&#13;|&#x0?d;|\r/gi, '')
    .replace(/&#10;|&#x0?a;|<br\s*\/?>/gi, '\n')
    .trim()

interface HistoryListProps {
  histories: UsageHistory[]
  loading: boolean
  expired: boolean
  benefitName: string
  onReclaim: (history: UsageHistory, remainingUnused: number) => void
}

export function HistoryList({ histories, loading, expired, benefitName, onReclaim }: HistoryListProps) {
  const t = useTranslations('BenefitDetail')
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({})

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (histories.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <History size={32} className="mx-auto mb-2 opacity-30" />
        <p>{t('noUsageHistory')}</p>
        <p className="text-xs mt-1">{t('historyWillAppear')}</p>
      </div>
    )
  }

  return (
    <div id="benefit-detail-history-list" className="space-y-3 max-h-100 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-primary/30 scrollbar-track-gray-100 hover:scrollbar-thumb-primary/50">
      {histories.map((history) => {
        const qtyUsed = Number(history.qty1) || Number(history.qty2) || Number(history.qty3) || 0
        const eventName = getHistoryEvent(history)?.event_detail?.event_name
        const participants = getParticipants(history)
        const hasParticipants = participants.length > 0
        const isExpanded = expandedItems[history.id] || false
        const remainingUnused = Math.max(0, qtyUsed - participants.length)
        const slotLabel = qtyUsed !== 1 ? t('slots') : t('slot')

        return (
          <div className="rounded-lg border border-border" key={history.id}>
            <div className="w-full flex items-center justify-between p-3 text-left max-[640px]:flex-col max-[640px]:items-start max-[640px]:gap-2">
              <div className="flex items-center gap-3 flex-1 min-w-0 max-[640px]:w-full">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-label={t('participantsList', { count: participants.length })}
                  onClick={() => setExpandedItems((prev) => ({ ...prev, [history.id]: !prev[history.id] }))}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <ChevronRight size={16} className={`text-muted-foreground transition-transform duration-200 shrink-0 ${isExpanded ? 'rotate-90' : ''}`} />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm line-clamp-3 whitespace-pre-line">
                    {eventName || formatDescription(history.description) || benefitName || t('benefitUsed')}
                  </p>
                  <p className="text-[11px] text-muted-foreground max-[640px]:text-[10px]">
                    {t('voucherCode')}: <span className="font-semibold">{history.redeem_code}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground max-[640px]:text-[10px]">
                    <span className="flex items-center gap-1">
                      <Clock size={10} /> {formatDateTime(history.used_at)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users size={10} /> {qtyUsed} {slotLabel}
                    </span>
                    {hasParticipants && (
                      <span className="flex items-center gap-1 text-primary">
                        <CheckCircle size={12} /> {participants.length} {t('used')}
                      </span>
                    )}
                    {remainingUnused > 0 && (
                      <span className="flex items-center gap-1 text-secondary">
                        ⏳ {remainingUnused} {t('unused')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {remainingUnused > 0 && !expired && (
                <div className="flex items-center gap-2 max-[640px]:w-full max-[640px]:justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-accent/80 border-accent/30 gap-1 text-xs h-8 cursor-pointer"
                    onClick={() => onReclaim(history, remainingUnused)}
                  >
                    <RefreshCw size={12} />
                    <span className="max-[640px]:hidden">{t('moveSlots', { count: remainingUnused })}</span>
                    <span className="hidden max-[640px]:inline">{t('move', { count: remainingUnused })}</span>
                  </Button>
                </div>
              )}
            </div>

            {isExpanded && (
              <div className="border-t border-border p-3 space-y-2 bg-muted/10">
                <p className="text-xs font-medium text-foreground">
                  {t('participantsList', { count: participants.length })}
                </p>
                {participants.map((p, i) => (
                  <div key={`${p.email}-${i}`} className="text-sm py-1 border-b border-border/50 last:border-0">
                    <div className="font-medium max-[640px]:text-xs">{p.fullname}</div>
                    <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 mt-0.5 max-[640px]:text-[10px]">
                      <span>✉️ {p.email}</span>
                      {p.phone && <span>📞 {p.phone}</span>}
                    </div>
                  </div>
                ))}
                {!hasParticipants && (
                  <div className="text-sm text-muted-foreground max-[640px]:text-xs">
                    {t('noParticipantsUsed')} {qtyUsed} {slotLabel} {t('stillAvailable')}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}