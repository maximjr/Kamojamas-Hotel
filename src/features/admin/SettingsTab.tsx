import { useState } from "react";
import { Building, Users, Calendar, Shield, CreditCard, Bell, Globe, Lock } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

export function SettingsTab() {
  const { userData } = useAuth();
  const [activeSection, setActiveSection] = useState("property");

  const navigation = [
    { id: "property", label: "Property Details", icon: Building },
    { id: "billing", label: "Billing & Plans", icon: CreditCard },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: Lock },
    { id: "api", label: "API & Integrations", icon: Globe },
  ];

  return (
    <div className="flex flex-col md:flex-row gap-8 animate-in fade-in duration-500">
      {/* Settings Navigation */}
      <aside className="w-full md:w-64 shrink-0">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 px-2">Settings</h2>
        <nav className="space-y-1">
          {navigation.map((item) => {
             const Icon = item.icon;
             const isActive = activeSection === item.id;
             return (
               <button
                 key={item.id}
                 onClick={() => setActiveSection(item.id)}
                 className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                   isActive ? "bg-slate-100 text-slate-900" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                 }`}
               >
                 <Icon size={18} className={isActive ? "text-slate-900" : "text-gray-400"} />
                 {item.label}
               </button>
             );
          })}
        </nav>
      </aside>

      {/* Settings Content */}
      <div className="flex-1 max-w-4xl">
        {activeSection === "property" && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Property Details</h3>
              <p className="text-sm text-gray-500 mt-1">Manage your public property information and branding.</p>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-6">
                <div className="sm:col-span-4">
                  <label htmlFor="company-name" className="block text-sm font-medium text-gray-700">Property Name</label>
                  <div className="mt-1">
                    <input type="text" name="company-name" id="company-name" defaultValue="Kamojamas" className="shadow-sm focus:ring-slate-900 focus:border-slate-900 block w-full sm:text-sm border-gray-300 rounded-md" />
                  </div>
                </div>

                <div className="sm:col-span-6">
                  <label htmlFor="about" className="block text-sm font-medium text-gray-700">Description</label>
                  <div className="mt-1">
                    <textarea id="about" name="about" rows={3} defaultValue="Exclusive private retreat..." className="shadow-sm focus:ring-slate-900 focus:border-slate-900 block w-full sm:text-sm border border-gray-300 rounded-md"></textarea>
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-xl flex justify-end">
               <button className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors">
                 Save Changes
               </button>
            </div>
          </div>
        )}

        {/* Placeholder for other sections */}
        {activeSection !== "property" && (
           <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Coming Soon</h3>
              <p className="text-sm text-gray-500">This configuration section is currently under development.</p>
           </div>
        )}
      </div>
    </div>
  );
}
