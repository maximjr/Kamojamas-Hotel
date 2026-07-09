import { useState } from 'react';
import { Mail, MessageSquare, Plus, Power, Settings2, ShieldAlert } from 'lucide-react';

interface Rule {
  id: string;
  name: string;
  event: string;
  channels: ("email" | "sms" | "in_app")[];
  audience: "guest" | "admin";
  status: "active" | "inactive";
}

const mockRules: Rule[] = [
  // Guest Rules
  { id: "1", name: "Booking Confirmation", event: "booking_created", channels: ["email", "sms"], audience: "guest", status: "active" },
  { id: "2", name: "Pre-arrival Reminder", event: "3_days_before_checkin", channels: ["email"], audience: "guest", status: "active" },
  { id: "3", name: "Check-in Reminder", event: "day_of_checkin", channels: ["sms"], audience: "guest", status: "active" },
  { id: "4", name: "Check-out Reminder", event: "morning_of_checkout", channels: ["sms"], audience: "guest", status: "inactive" },
  { id: "5", name: "Cancellation Notice", event: "booking_cancelled", channels: ["email"], audience: "guest", status: "active" },
  // Admin Rules
  { id: "6", name: "New Booking Alert", event: "booking_created", channels: ["in_app", "email"], audience: "admin", status: "active" },
  { id: "7", name: "Booking Conflict", event: "booking_conflict", channels: ["in_app", "sms"], audience: "admin", status: "active" },
  { id: "8", name: "Payment Failure", event: "payment_failed", channels: ["in_app", "email"], audience: "admin", status: "active" },
  { id: "9", name: "Room Maintenance Alert", event: "room_maintenance", channels: ["in_app"], audience: "admin", status: "inactive" },
];

export function AutomationRules() {
  const [rules, setRules] = useState<Rule[]>(mockRules);
  const [filter, setFilter] = useState<"all" | "guest" | "admin">("all");

  const toggleStatus = (id: string) => {
    setRules(rules.map(r => r.id === id ? { ...r, status: r.status === "active" ? "inactive" : "active" } : r));
  };

  const filteredRules = rules.filter(r => filter === "all" || r.audience === filter);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Automation Workflows</h2>
          <p className="text-sm text-gray-500 mt-1">Manage event-driven notifications across Email, SMS, and In-App channels.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="bg-gray-100 rounded-lg p-1 flex">
            {["all", "guest", "admin"].map(opt => (
               <button 
                 key={opt}
                 onClick={() => setFilter(opt as any)}
                 className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${filter === opt ? "bg-white text-slate-900 shadow-sm" : "text-gray-500 hover:text-gray-900"}`}
               >
                 {opt}
               </button>
            ))}
          </div>
          <button className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
            <Plus size={16} /> New Rule
          </button>
        </div>
      </div>

      <div className="divide-y divide-gray-100">
        {filteredRules.map((rule) => (
          <div key={rule.id} className="p-6 hover:bg-gray-50 flex items-center justify-between transition-colors">
            <div className="flex items-start gap-4">
               <div className={`p-2 rounded-full ${rule.audience === "admin" ? "bg-amber-100 text-amber-600" : "bg-indigo-100 text-indigo-600"}`}>
                  {rule.audience === "admin" ? <ShieldAlert size={20} /> : <Mail size={20} />}
               </div>
               <div>
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                     {rule.name}
                     {rule.status === "active" && <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full uppercase tracking-wider">Active</span>}
                     {rule.status === "inactive" && <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full uppercase tracking-wider">Paused</span>}
                  </h3>
                  <div className="flex items-center gap-4 mt-2">
                     <p className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded">on: {rule.event}</p>
                     
                     <div className="flex items-center gap-2">
                        {rule.channels.includes("email") && <span className="flex items-center gap-1 text-xs text-gray-600"><Mail size={12} /> Email</span>}
                        {rule.channels.includes("sms") && <span className="flex items-center gap-1 text-xs text-gray-600"><MessageSquare size={12} /> SMS</span>}
                        {rule.channels.includes("in_app") && <span className="flex items-center gap-1 text-xs text-gray-600"><ShieldAlert size={12} /> In-App</span>}
                     </div>
                  </div>
               </div>
            </div>

            <div className="flex items-center gap-3">
               <button className="p-2 text-gray-400 hover:text-slate-900 hover:bg-gray-100 rounded-md transition-colors" title="Settings">
                 <Settings2 size={18} />
               </button>
               <button 
                 onClick={() => toggleStatus(rule.id)}
                 className={`p-2 rounded-md transition-colors ${rule.status === "active" ? "text-red-500 hover:bg-red-50" : "text-green-600 hover:bg-green-50"}`}
                 title={rule.status === "active" ? "Pause Rule" : "Activate Rule"}
               >
                 <Power size={18} />
               </button>
            </div>
          </div>
        ))}
        {filteredRules.length === 0 && (
          <div className="p-12 text-center text-gray-500">
             No automation rules configured for this audience.
          </div>
        )}
      </div>
    </div>
  );
}
