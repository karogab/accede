"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";

interface AccordionItem {
  id: string;
  title: string;
  content: string;
}

interface AccordionProps {
  items: AccordionItem[];
}

export function Accordion({ items }: AccordionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="divide-y divide-border-subtle rounded-card border border-border-subtle">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors hover:bg-surface-elevated-2"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
            >
              <span className="font-medium text-content-primary">{item.title}</span>
              <span className="text-content-tertiary">{isOpen ? "−" : "+"}</span>
            </button>
            <div
              className={cn(
                "overflow-hidden px-5 transition-all duration-300 ease-premium",
                isOpen ? "max-h-96 pb-4" : "max-h-0",
              )}
            >
              <p className="text-sm leading-relaxed text-content-secondary">
                {item.content}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
