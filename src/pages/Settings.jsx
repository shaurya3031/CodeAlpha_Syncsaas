import React from 'react';
import { Settings as SettingsIcon } from 'lucide-react';

export default function Settings() {
  return (
    <div className="p-8 max-w-7xl mx-auto h-full flex flex-col justify-center items-center">
      <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-6">
        <SettingsIcon className="w-10 h-10 text-primary" />
      </div>
      <h1 className="text-3xl font-bold text-foreground mb-4">Account Settings</h1>
      <p className="text-muted-foreground text-center max-w-md">
        This is a placeholder page for settings. Here you would configure notifications, billing, profile details, and preferences.
      </p>
    </div>
  );
}
