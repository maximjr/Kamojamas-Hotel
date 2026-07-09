import { useState } from "react";
import { Mail, MessageSquare, Bell, Clock, Settings, Plus, Zap, AlertCircle } from "lucide-react";
import { AutomationRules } from "./AutomationRules";
import { NotificationHistory } from "./NotificationHistory";
import { NotificationCenter } from "./NotificationCenter";

export function AutomationsTab() {
  const [activeView, setActiveView] = useState<"rules" | "history" | "center">("rules");

  const views = [
    { id: "rules", label: "Automation Rules", icon: Zap },
    { id: "history", label: "Notification History", icon: Clock },
    { id: "center", label: "Notification Center", icon: Bell },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-gray-200 w-fit">
        {views.map((view) => {
          const Icon = view.icon;
          const isActive = activeView === view.id;
          return (
            <button
              key={view.id}
              onClick={() => setActiveView(view.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                isActive 
                  ? "bg-slate-100 text-slate-900 shadow-sm" 
                  : "text-gray-500 hover:text-gray-900 hover:bg-gray-50"
              }`}
            >
              <Icon size={16} className={isActive ? "text-indigo-600" : "text-gray-400"} />
              {view.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {activeView === "rules" && <AutomationRules />}
        {activeView === "history" && <NotificationHistory />}
        {activeView === "center" && <NotificationCenter />}
      </div>
    </div>
  );
}
