
import type { ReactNode } from "react";

type Tab = {
  id: string;
  label: string;
  content: ReactNode;
};

type TabsProps = {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
};

export function Tabs({
  tabs,
  active,
  onChange
}: TabsProps) {
  return (
    <div>
      <div className="flex border-b border-border" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={[
              "min-h-11 px-5 text-sm border-b-2",
              active === tab.id
                ? "border-shu text-sumi"
                : "border-transparent text-muted"
            ].join(" ")}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {tabs.map((tab) =>
        active === tab.id ? (
          <div
            key={tab.id}
            id={`panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab.id}`}
            className="py-5"
          >
            {tab.content}
          </div>
        ) : null
      )}
    </div>
  );
}
