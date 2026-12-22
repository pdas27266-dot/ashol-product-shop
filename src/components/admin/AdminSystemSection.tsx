import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BookOpen,
  Download,
  ListChecks,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  AdminModerator,
  CustomOrderStatusDef,
  ErpStateBundle,
  Language,
  ModeratorPermissions,
  OrderRecord,
} from '../../types/store';
import { CORE_ORDER_STATUS_DEFS, validateBackupJson } from '../../utils/erpEngine';
import { formatBdt } from '../../utils/commerce';
import { AdminModeratorsSection } from './AdminModeratorsSection';

interface AdminSystemSectionProps {
  lang: Language;
  initialSubTab?: 'trash' | 'statuses' | 'staff' | 'security' | 'help';
  isSuperAdmin: boolean;
  deletedOrders: OrderRecord[];
  deletedCustomerPhones: string[];
  customStatuses: CustomOrderStatusDef[];
  moderators: AdminModerator[];
  activityLogs: ActivityLogEntry[];
  erpState: ErpStateBundle;
  onRestoreOrder: (orderId: string) => void;
  onPermanentlyDeleteOrder: (orderId: string) => void;
  onRestoreCustomerPhone: (phone: string) => void;
  onPermanentlyDeleteCustomerPhone: (phone: string) => void;
  onSaveCustomStatuses: (next: CustomOrderStatusDef[]) => void;
  onRestoreBackup: (data: Partial<ErpStateBundle>) => void;
  onCreateModerator: (payload: {
    fullName: string;
    identifier: string;
    roleLabel: string;
    password?: string;
    permissions: ModeratorPermissions;
  }) => Promise<void>;
  onUpdateModerator: (
    modId: string,
    payload: {
      fullName?: string;
      roleLabel?: string;
      active?: boolean;
      permissions?: ModeratorPermissions;
      password?: string;
    }
  ) => Promise<void>;
  onDeleteModerator: (modId: string) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminSystemSection({
  lang,
  initialSubTab = 'trash',
  isSuperAdmin,
  deletedOrders,
  deletedCustomerPhones,
  customStatuses,
  moderators,
  activityLogs,
  erpState,
  onRestoreOrder,
  onPermanentlyDeleteOrder,
  onRestoreCustomerPhone,
  onPermanentlyDeleteCustomerPhone,
  onSaveCustomStatuses,
  onRestoreBackup,
  onCreateModerator,
  onUpdateModerator,
  onDeleteModerator,
  onNotify,
}: AdminSystemSectionProps) {
  const [subTab, setSubTab] = useState<'trash' | 'statuses' | 'staff' | 'security' | 'help'>(
    initialSubTab
  );
  const [newStatusEn, setNewStatusEn] = useState('');
  const [newStatusBn, setNewStatusBn] = useState('');
  const [newStatusColor, setNewStatusColor] = useState<CustomOrderStatusDef['color']>('blue');
  const [backupError, setBackupError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleAddCustomStatus = (e: FormEvent) => {
    e.preventDefault();
    if (newStatusEn.trim().length < 2) return;
    const id = newStatusEn
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    if (!id) return;
    if ([...CORE_ORDER_STATUS_DEFS, ...customStatuses].some((s) => s.id === id)) return;
    onSaveCustomStatuses([
      ...customStatuses,
      {
        id,
        labelEn: newStatusEn.trim(),
        labelBn: newStatusBn.trim() || newStatusEn.trim(),
        color: newStatusColor,
      },
    ]);
    setNewStatusEn('');
    setNewStatusBn('');
    onNotify(lang === 'bn' ? 'নতুন অর্ডার স্ট্যাটাস যোগ হয়েছে' : 'Custom order status created');
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(erpState, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashol-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(lang === 'bn' ? 'সিস্টেম ব্যাকআপ ডাউনলোড হয়েছে' : 'System JSON backup downloaded');
  };

  const handleImportBackup = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError('');
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = validateBackupJson(text);
      if (!result.valid || !result.data) {
        setBackupError(result.error || 'Invalid backup file.');
        return;
      }
      onRestoreBackup(result.data);
      onNotify(lang === 'bn' ? 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে!' : 'Backup restored successfully!');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('trash')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'trash'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'ট্র্যাশ ম্যানেজমেন্ট' : 'Trash'} ({deletedOrders.length + deletedCustomerPhones.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('statuses')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'statuses'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ListChecks className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'অর্ডার স্ট্যাটাস' : 'Order Statuses'}
        </button>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setSubTab('staff')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'staff'
                ? 'bg-[#111827] text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#F97316]" />
            {lang === 'bn' ? 'স্টাফ ও রোল' : 'Staff & Roles'}
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('security')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'security'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'সিকিউরিটি ও ব্যাকআপ' : 'Security & Backup'}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('help')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
            subTab === 'help'
              ? 'bg-[#111827] text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-[#F97316]" />
          {lang === 'bn' ? 'হেল্প ও গাইড' : 'Help & Guide'}
        </button>
      </div>

      {/* 1. Trash Management */}
      {subTab === 'trash' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'ডিলিট করা অর্ডারসমূহ' : 'Deleted Orders (Trash)'}
            </h2>
            {deletedOrders.length === 0 ? (
              <p className="text-xs text-gray-500">
                {lang === 'bn' ? 'ট্র্যাশে কোনো অর্ডার নেই।' : 'No deleted orders in trash.'}
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {deletedOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#111827]">{order.orderId}</p>
                      <p className="text-gray-500">
                        {order.customerName} ({order.phone}) · {formatBdt(order.total, lang)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRestoreOrder(order.orderId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        {lang === 'bn' ? 'রিস্টোর' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentlyDeleteOrder(order.orderId)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'স্থায়ী মুছুন' : 'Delete Forever'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'ডিলিট করা কাস্টমার রেকর্ড' : 'Deleted Customer Records'}
            </h2>
            {deletedCustomerPhones.length === 0 ? (
              <p className="text-xs text-gray-500">
                {lang === 'bn' ? 'ট্র্যাশে কোনো কাস্টমার নেই।' : 'No deleted customers in trash.'}
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {deletedCustomerPhones.map((phone) => (
                  <div key={phone} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#111827]">{phone}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRestoreCustomerPhone(phone)}
                        className="px-2.5 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'রিস্টোর' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPermanentlyDeleteCustomerPhone(phone)}
                        className="px-2.5 py-1 rounded bg-red-600 text-white font-bold cursor-pointer"
                      >
                        {lang === 'bn' ? 'মুছুন' : 'Remove'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Order Status Customization */}
      {subTab === 'statuses' && (
        <div className="space-y-4">
          <form onSubmit={handleAddCustomStatus} className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[#111827]">
              {lang === 'bn' ? 'নতুন কাস্টম অর্ডার স্ট্যাটাস তৈরি করুন' : 'Create Custom Order Status'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={newStatusEn}
                onChange={(e) => setNewStatusEn(e.target.value)}
                placeholder="Label EN (e.g. Packaging)"
                required
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <input
                type="text"
                value={newStatusBn}
                onChange={(e) => setNewStatusBn(e.target.value)}
                placeholder="বাংলা নাম (যেমন: প্যাকিং চলছে)"
                className="px-3 py-2 rounded-lg border border-gray-300 text-xs"
              />
              <select
                value={newStatusColor}
                onChange={(e) => setNewStatusColor(e.target.value as CustomOrderStatusDef['color'])}
                className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs font-bold"
              >
                <option value="blue">Blue</option>
                <option value="orange">Orange</option>
                <option value="amber">Amber</option>
                <option value="purple">Indigo</option>
                <option value="emerald">Emerald</option>
                <option value="red">Red</option>
                <option value="slate">Slate</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#111827] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'যোগ করুন' : 'Add Status'}
              </button>
            </div>
          </form>

          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500">
              {lang === 'bn' ? 'সকল অর্ডার স্ট্যাটাস' : 'Active Order Statuses (Core + Custom)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {CORE_ORDER_STATUS_DEFS.map((st) => (
                <div
                  key={st.id}
                  className="px-3 py-2.5 rounded-lg border border-gray-200 bg-[#F8FAFC] flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-[#111827]">{st.labelEn}</p>
                    <p className="text-[11px] text-gray-500">{st.labelBn}</p>
                  </div>
                  <span className="text-[10px] font-mono uppercase text-gray-400">CORE</span>
                </div>
              ))}
              {customStatuses.map((st) => (
                <div
                  key={st.id}
                  className="px-3 py-2.5 rounded-lg border border-orange-200 bg-orange-50/40 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-[#111827]">{st.labelEn}</p>
                    <p className="text-[11px] text-gray-500">{st.labelBn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveCustomStatuses(customStatuses.filter((item) => item.id !== st.id))
                    }
                    className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Staff & Roles */}
      {subTab === 'staff' && isSuperAdmin && (
        <AdminModeratorsSection
          lang={lang}
          moderators={moderators}
          onCreateModerator={onCreateModerator}
          onUpdateModerator={onUpdateModerator}
          onDeleteModerator={onDeleteModerator}
        />
      )}

      {/* 4. Security, Activity Logs & Backup */}
      {subTab === 'security' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'সিস্টেম ব্যাকআপ ও রিস্টোর' : 'Database Backup & Restore (JSON)'}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {lang === 'bn'
                  ? 'কুপন, CMS পেজ, কুরিয়ার, রিভিউ, SMS টেমপ্লেট ও অর্ডার মেটাডাটা এক ক্লিকে ব্যাকআপ নিন।'
                  : 'Download a full snapshot of your ERP configuration or restore from a previous backup file.'}
              </p>
              {backupError && <p className="text-xs text-red-600 font-semibold mt-1">{backupError}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'ব্যাকআপ ডাউনলোড' : 'Export Backup'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                onChange={handleImportBackup}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-[#111827] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#F97316]" />
                {lang === 'bn' ? 'ব্যাকআপ রিস্টোর' : 'Restore JSON'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100">
              <h3 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? 'অ্যাক্টিভিটি ও সিকিউরিটি লগ' : 'Admin Activity & Security Logs'}
              </h3>
            </div>
            {activityLogs.length === 0 ? (
              <p className="p-6 text-center text-xs text-gray-500">
                {lang === 'bn' ? 'এখনো কোনো অ্যাক্টিভিটি লগ নেই।' : 'No activity logs recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-gray-200 text-[11px] font-semibold uppercase text-gray-500">
                      <th className="py-2.5 px-4">Timestamp</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Action</th>
                      <th className="py-2.5 px-3">Detail</th>
                      <th className="py-2.5 px-4">Actor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {activityLogs.slice(0, 60).map((log) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 text-gray-500 whitespace-nowrap tabular-nums">
                          {new Date(log.timestampIso).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-bold uppercase text-[#EA580C]">
                          {log.category}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#111827]">{log.action}</td>
                        <td className="py-2.5 px-3 text-gray-600">{log.detail}</td>
                        <td className="py-2.5 px-4 font-mono text-gray-500">{log.actor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. Help & Documentation */}
      {subTab === 'help' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              titleEn: '1. Order Processing & Courier Booking',
              titleBn: '১. অর্ডার প্রসেসিং ও কুরিয়ার বুকিং',
              bodyEn:
                'Review incoming orders in Orders & Dispatch. Update statuses (Confirmed, Ready to Ship, Shipped, Delivered) and click the Truck icon to book Steadfast, Pathao, or RedX parcels with auto-filled customer details and tracking IDs.',
              bodyBn:
                'অর্ডার ও ডিসপ্যাচ ট্যাবে নতুন অর্ডার দেখে স্ট্যাটাস আপডেট করুন। ট্রাক আইকনে ক্লিক করে এক ক্লিকেই Steadfast, Pathao বা RedX-এ পার্সেল বুক করে ট্র্যাকিং নম্বর তৈরি করুন।',
            },
            {
              titleEn: '2. Products, Variants & Real-Time Stock',
              titleBn: '২. প্রোডাক্ট, ভ্যারিয়েন্ট ও স্টক ম্যানেজমেন্ট',
              bodyEn:
                'Add SKU, gallery images, Size/Color variants, purchase price, and reorder level when adding products. Stock automatically deducts on checkout and restores if an order is cancelled or returned.',
              bodyBn:
                'প্রোডাক্ট যোগ করার সময় SKU, সাইজ/কালার ভ্যারিয়েন্ট, ক্রয়মূল্য এবং রি-অর্ডার লেভেল দিন। অর্ডার হলে স্টক অটোমেটিক কমবে এবং ক্যান্সেল বা রিটার্ন হলে আবার যুক্ত হবে।',
            },
            {
              titleEn: '3. Fake Order Guard & Abandoned Carts',
              titleBn: '৩. ফেক অর্ডার প্রোটেকশন ও অসম্পূর্ণ অর্ডার',
              bodyEn:
                'Monitor abandoned carts in Incomplete Orders and contact shoppers on WhatsApp/Phone to convert them. Block repeat-cancelling numbers and adjust hourly/duplicate limits in Customers & Guard.',
              bodyBn:
                'অসম্পূর্ণ অর্ডার ট্যাব থেকে কাস্টমারকে কল/হোয়াটসঅ্যাপ করে অর্ডার কনফার্ম করুন। কাস্টমার ট্যাব থেকে সন্দেহজনক নম্বর ব্লক ও ঘণ্টায় অর্ডার সীমা সেট করুন।',
            },
            {
              titleEn: '4. Finance, Profit & Marketing Campaigns',
              titleBn: '৪. লাভ-ক্ষতি, কুপন ও মার্কেটিং ক্যাম্পেইন',
              bodyEn:
                'Track daily/monthly net profit, order-wise & product-wise margins, and business expenses in Finance. Create percentage/fixed coupons, custom landing pages (?page=slug), and connect FB Pixel, GA4 & GTM in Marketing.',
              bodyBn:
                'ফিন্যান্স ট্যাবে প্রতিদিনের লাভ, প্রোডাক্ট ওয়াইজ লাভ এবং সব খরচ হিসাব করুন। মার্কেটিং ট্যাব থেকে কুপন, স্পেশাল ল্যান্ডিং পেজ ও Facebook Pixel/GA4/GTM সেট করুন।',
            },
          ].map((guide) => (
            <div key={guide.titleEn} className="bg-white rounded-xl border border-gray-200 p-4 space-y-1.5">
              <h3 className="text-sm font-extrabold text-[#111827]">
                {lang === 'bn' ? guide.titleBn : guide.titleEn}
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                {lang === 'bn' ? guide.bodyBn : guide.bodyEn}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
