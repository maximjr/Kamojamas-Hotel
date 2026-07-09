import React, { useEffect, useState } from 'react';
import { checkEnvVars } from '../lib/firebase';
import { AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

export function EnvironmentValidator({ children }: { children: React.ReactNode }) {
  const [missingVars, setMissingVars] = useState<string[]>([]);

  useEffect(() => {
    const missing = checkEnvVars().map(key => {
      // Map back to VITE_ keys for display
      if (key === 'apiKey') return 'VITE_FIREBASE_API_KEY';
      if (key === 'authDomain') return 'VITE_FIREBASE_AUTH_DOMAIN';
      if (key === 'projectId') return 'VITE_FIREBASE_PROJECT_ID';
      if (key === 'storageBucket') return 'VITE_FIREBASE_STORAGE_BUCKET';
      if (key === 'messagingSenderId') return 'VITE_FIREBASE_MESSAGING_SENDER_ID';
      if (key === 'appId') return 'VITE_FIREBASE_APP_ID';
      if (key === 'measurementId') return 'VITE_FIREBASE_MEASUREMENT_ID';
      if (key === 'recaptchaSiteKey') return 'VITE_RECAPTCHA_SITE_KEY';
      return key;
    });

    if (missing.length > 0) {
      setMissingVars(missing);
      console.warn('Missing environment variables:', missing);
    }
  }, []);

  if (missingVars.length > 0) {
    return (
      <div className="min-h-[100dvh] bg-oxblood flex flex-col items-center justify-center p-6 text-white font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-xl w-full bg-white/5 border border-red-500/30 p-8 rounded-xl backdrop-blur-sm"
        >
          <div className="flex items-center gap-4 border-b border-red-500/30 pb-6 mb-6">
            <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center shrink-0">
              <AlertTriangle className="text-red-400" size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-serif text-red-400">Application failed to initialize</h2>
              <p className="text-white/60 text-sm mt-1">Missing required deployment configuration</p>
            </div>
          </div>
          
          <div className="space-y-6">
            <p className="text-sm text-white/80 leading-relaxed">
              The application cannot start because the following environment variables are not set in your Vercel or hosting environment.
            </p>
            
            <div className="bg-black/40 rounded-lg p-4 font-mono text-sm border border-white/10">
              <ul className="space-y-2">
                {missingVars.map(v => (
                  <li key={v} className="flex items-center gap-3 text-red-300">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full inline-block shrink-0"></span>
                    {v}
                  </li>
                ))}
              </ul>
            </div>
            
            <div className="bg-gold/10 border border-gold/30 rounded-lg p-4">
              <h3 className="text-gold font-bold text-sm mb-2 uppercase tracking-wider">How to fix this:</h3>
              <ol className="list-decimal pl-5 space-y-2 text-sm text-white/80">
                <li>Go to your Vercel Project Dashboard.</li>
                <li>Navigate to <strong>Settings &gt; Environment Variables</strong>.</li>
                <li>Add all the variables listed above.</li>
                <li>Trigger a new deployment.</li>
              </ol>
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end">
              <button 
                onClick={() => window.location.reload()} 
                className="bg-white/10 hover:bg-white/20 text-white px-6 py-2 rounded font-medium transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}
