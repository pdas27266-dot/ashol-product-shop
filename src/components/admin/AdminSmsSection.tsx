import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { Language, SmsDispatchLog, SmsTemplateConfig } from '../../types/store';
import { renderSmsTemplate } from '../../utils/erpEngine';

interface AdminSmsSectionProps {
  lang: Language;
  templates: SmsTemplateConfig[];
  smsLogs: SmsDispatchLog[];
  storeName: string;
  onSaveTemplates: (next: SmsTemplateConfig[]) => void;
  onSendTestSms: (log: SmsDispatchLog) => void;
  onNotify: (msg: string) => void;
}

const VARIABLES = ['{{customerName}}', '{{orderId}}', '{{amount}}', '{{trackingCode}}', '{{storeName}}'];

export function AdminSmsSection({
  lang,
  templates,
  smsLogs,
  storeName,
  onSaveTemplates,
  onSendTestSms,
  onNotify,
}: AdminSmsSectionProps) {
  const [selectedEvent, setSelectedEvent] = useState(templates[0]?.event || 'new_order');
  const [testPhone, setTestPhone] = useState('01789631882');

  const activeTemplate = templates.find((t) => t.event === selectedEvent) || templates[0];

  const updateActive = (patch: Partial<SmsTemplateConfig>) => {
    if (!activeTemplate) return;
    onSaveTemplates(
      templates.map((t) => (t.event === activeTemplate.event ? { ...t, ...patch } : t))
    );
  };

  const previewText = activeTemplate
    ? renderSmsTemplate(activeTemplate.body, {
        customerName: 'Farhana Akter',
        orderId: 'APS-261222-4821',
        amount: 920,
        trackingCode: 'SF-4821-9041',
        storeName,
      })
    : '';

  const handleTestSend = () => {
    if (!activeTemplate) return;
    onSendTestSms({
      id: `sms_${Date.now()}`,
      orderId: 'TEST-ORDER',
      phone: testPhone.trim() || '01789631882',
      event: activeTemplate.event,
      message: previewText,
      status: 'simulated',
      timestampIso: new Date().toISOString(),
    });
    onNotify(lang === 'bn' ? 'টেস্ট SMS লগ করা হয়েছে' : 'Test SMS logged to dispatch history');
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Template Picker */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 p-3 space-y-1.5">
          <p className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
            {lang === 'bn' ? 'SMS ইভেন্ট টেমপ্লেট' : 'SMS Event Templates'}
          </p>
          {templates.map((tpl) => (
            <button
              key={tpl.event}
              type="button"
              onClick={() => setSelectedEvent(tpl.event)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer ${
                activeTemplate?.event === tpl.event
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span>{lang === 'bn' ? tpl.labelBn : tpl.labelEn}</span>
              <span
                className={`text-[10px] font-extrabold uppercase ${
                  tpl.enabled ? 'text-emerald-400' : 'text-gray-400'
                }`}
              >
                {tpl.enabled ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>

        {/* Editor & Live Preview */}
        {activeTemplate && (
          <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
              <h2 className="text-sm font-extrabold text-[#111827] flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#F97316]" />
                {lang === 'bn' ? activeTemplate.labelBn : activeTemplate.labelEn}
              </h2>
              <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeTemplate.enabled}
                  onChange={(e) => updateActive({ enabled: e.target.checked })}
                  className="w-4 h-4 accent-[#F97316]"
                />
                {lang === 'bn' ? 'অটো SMS চালু' : 'Auto-Send Enabled'}
              </label>
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-bold text-gray-500">
                {lang === 'bn' ? 'ডায়নামিক ভেরিয়েবল যোগ করুন:' : 'Click to insert dynamic variable:'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => updateActive({ body: `${activeTemplate.body} ${v}`.trim() })}
                    className="px-2 py-1 rounded border border-gray-200 bg-[#F8FAFC] hover:bg-orange-50 hover:border-[#F97316] text-[11px] font-mono font-bold text-[#111827] cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={activeTemplate.body}
              onChange={(e) => updateActive({ body: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs leading-relaxed focus:border-[#F97316] focus:outline-none"
            />

            <div className="rounded-xl bg-[#F8FAFC] border border-gray-200 p-3.5 space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                {lang === 'bn' ? 'লাইভ প্রিভিউ' : 'Live Rendered Preview'}
              </p>
              <p className="text-xs text-[#111827] leading-relaxed">{previewText}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="tel"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleTestSend}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'টেস্ট SMS পাঠান' : 'Send Test SMS'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SMS Dispatch Logs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-sm font-extrabold text-[#111827]">
            {lang === 'bn' ? 'SMS ডিসপ্যাচ লগ' : 'SMS Notification Dispatch Log'}
          </h3>
        </div>
        {smsLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-gray-500">
            {lang === 'bn'
              ? 'নতুন অর্ডার বা স্ট্যাটাস আপডেট হলে স্বয়ংক্রিয় SMS লগ এখানে জমা হবে।'
              : 'SMS alerts generated on order creation and status changes appear here automatically.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-3">Order / Phone</th>
                  <th className="py-2.5 px-3">Event</th>
                  <th className="py-2.5 px-4">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {smsLogs.slice(0, 50).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap tabular-nums">
                      {new Date(log.timestampIso).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                      <strong>{log.orderId}</strong> · {log.phone}
                    </td>
                    <td className="py-2.5 px-3 uppercase font-bold text-[#EA580C]">{log.event}</td>
                    <td className="py-2.5 px-4 text-gray-700 max-w-md">{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
