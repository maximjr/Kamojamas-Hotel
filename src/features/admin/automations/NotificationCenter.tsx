import { useState } from 'react';
import { Bell, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { format, subHours, subMinutes } from 'date-fns';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "alert";
  timestamp: Date;
  read: boolean;
}

const mockNotifications: Notification[] = [
  { id: "1", title: "New Booking Added", message: "Reservation #10923 confirmed for Deluxe Suite.", type: "success", timestamp: subMinutes(new Date(), 5), read: false },
  { id: "2", title: "Payment Failed", message: "Stripe payment failed for reservation #10920.", type: "alert", timestamp: subMinutes(new Date(), 45), read: false },
  { id: "3", title: "Room Maintenance", message: "Room 304 reported an AC issue.", type: "warning", timestamp: subHours(new Date(), 2), read: true },
  { id: "4", title: "System Update", message: "Platform maintenance scheduled for 2 AM UTC.", type: "info", timestamp: subHours(new Date(), 5), read: true },
  { id: "5", title: "Booking Conflict", message: "Overlapping reservation detected for Room 102.", type: "alert", timestamp: subHours(new Date(), 24), read: true },
];

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);

  const markAllRead = () => setNotifications(notifications.map(n => ({ ...n, read: true })));
  
  const dismiss = (id: string) => setNotifications(notifications.filter(n => n.id !== id));

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-6 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
             <Bell className="text-gray-400" size={24} />
             {unreadCount > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></span>}
          </div>
          <h2 className="text-lg font-semibold text-gray-900">In-App Notifications</h2>
        </div>
        {unreadCount > 0 && (
           <button onClick={markAllRead} className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
             Mark all as read
           </button>
        )}
      </div>

      <div className="divide-y divide-gray-100">
        {notifications.map((notification) => (
          <div key={notification.id} className={`p-4 sm:p-6 flex gap-4 transition-colors ${notification.read ? 'bg-white opacity-70' : 'bg-indigo-50/30'}`}>
             <div className="shrink-0 mt-1">
                {notification.type === 'success' && <CheckCircle2 className="text-green-500" size={20} />}
                {notification.type === 'alert' && <AlertCircle className="text-red-500" size={20} />}
                {notification.type === 'warning' && <AlertCircle className="text-amber-500" size={20} />}
                {notification.type === 'info' && <Info className="text-blue-500" size={20} />}
             </div>
             <div className="flex-1">
                <div className="flex items-start justify-between gap-4">
                  <h3 className={`text-sm font-medium ${notification.read ? 'text-gray-700' : 'text-gray-900'}`}>{notification.title}</h3>
                  <span className="text-xs text-gray-500 whitespace-nowrap">{format(notification.timestamp, 'h:mm a')}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
             </div>
             <button onClick={() => dismiss(notification.id)} aria-label="Dismiss notification" className="shrink-0 text-gray-500 hover:text-gray-900 self-start p-1.5 rounded-md hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1">
                <X size={16} />
             </button>
          </div>
        ))}
        {notifications.length === 0 && (
           <div className="p-12 text-center">
             <Bell className="mx-auto h-12 w-12 text-gray-300 mb-3" />
             <p className="text-gray-500">You're all caught up! No notifications.</p>
           </div>
        )}
      </div>
    </div>
  );
}
