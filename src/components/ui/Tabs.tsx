import { ReactNode } from 'react';
import { motion } from 'motion/react';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  layoutId?: string;
}

export function Tabs({ tabs, activeTab, onChange, layoutId = 'tab-underline' }: TabsProps) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-bordergrey" role="tablist">
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
              active ? 'text-acidtext' : 'text-ash hover:text-chalk'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="font-mono text-[11px] px-1.5 py-0.2 bg-elevated border border-bordergrey rounded-sm text-ash">
                {tab.count}
              </span>
            )}
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-acidtext"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
