import { useState } from 'react';
import { Mail, MessageSquare, Search, Filter, Calendar as CalendarIcon, CheckCircle2, XCircle } from 'lucide-react';
import { format, subMinutes, subHours, subDays } from 'date-fns';

interface Log {
  id: string;
  recipient: string;
  recipientName: string;
  type: string;
  channel: "email" | "sms";
  status: "delivered" | "failed" | "sent";
  timestamp: Date;
}

const mockLogs: Log[] = [
  { id: "L1", recipient: "john.doe@example.com", recipientName: "John Doe", type: "Booking Confirmation", channel: "email", status: "delivered", timestamp: subMinutes(new Date(), 12) },
  { id: "L2", recipient: "+1 555-0192", recipientName: "Sarah Smith", type: "Check-in Reminder", channel: "sms", status: "delivered", timestamp: subHours(new Date(), 3) },
  { id: "L3", recipient: "mike.jones@example.com", recipientName: "Mike Jones", type: "Cancellation Notice", channel: "email", status: "failed", timestamp: subHours(new Date(), 5) },
  { id: "L4", recipient: "+1 555-0100", recipientName: "Emma Wilson", type: "Pre-arrival Reminder", channel: "sms", status: "sent", timestamp: subDays(new Date(), 1) },
  { id: "L5", recipient: "david.b@example.com", recipientName: "David Brown", type: "Booking Confirmation", channel: "email", status: "delivered", timestamp: subDays(new Date(), 1) },
];

export function NotificationHistory() {
  const [logs] = useState<Log[]>(mockLogs);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredLogs = logs.filter(l => 
    l.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    l.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col min-h-[500px]">
      <div className="p-6 border-b border-gray-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Delivery History</h2>
          <p className="text-sm text-gray-500 mt-1">Logs of all automated messages sent to guests and staff.</p>
        </div>
        
        <div className="flex items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-64">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
             <input 
               type="text" 
               placeholder="Search by name, email, or rule..." 
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all outline-none"
             />
          </div>
          <button className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors bg-white">
             <Filter size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[800px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Recipient</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Rule / Content</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Channel</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date & Time</th>
              <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                   <div className="text-sm font-medium text-gray-900">{log.recipientName}</div>
                   <div className="text-xs text-gray-500 mt-0.5">{log.recipient}</div>
                </td>
                <td className="px-6 py-4">
                   <span className="text-sm text-gray-700 font-medium">{log.type}</span>
                </td>
                <td className="px-6 py-4">
                   <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700 shadow-sm border border-gray-200/50">
                      {log.channel === "email" ? <Mail size={12} /> : <MessageSquare size={12} />}
                      <span className="uppercase">{log.channel}</span>
                   </span>
                </td>
                <td className="px-6 py-4">
                   <div className="flex items-center gap-2 text-sm text-gray-600">
                      <CalendarIcon size={14} className="text-gray-400" />
                      {format(log.timestamp, "MMM d, yyyy 'at' h:mm a")}
                   </div>
                </td>
                <td className="px-6 py-4">
                   {log.status === "delivered" && <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700 bg-green-50 px-2.5 py-1 rounded-full"><CheckCircle2 size={12}/> Delivered</span>}
                   {log.status === "sent" && <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full"><CheckCircle2 size={12}/> Sent</span>}
                   {log.status === "failed" && <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 bg-red-50 px-2.5 py-1 rounded-full"><XCircle size={12}/> Failed</span>}
                </td>
              </tr>
            ))}
            {filteredLogs.length === 0 && (
               <tr>
                 <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                   No delivery logs match your search.
                 </td>
               </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
