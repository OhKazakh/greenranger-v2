"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Crossfades between two icons. Still until the first toggle, so nothing flashes on load. */
export function IconSwap({ on, onIcon, offIcon }: { on: boolean; onIcon: ReactNode; offIcon: ReactNode }) {
  const [last, setLast] = useState(on);
  const [toggled, setToggled] = useState(false);
  if (last !== on) {
    setLast(on);
    setToggled(true);
  }

  return (
    <span className="grid place-items-center" aria-hidden="true">
      {[onIcon, offIcon].map((icon, i) => {
        const visible = on === (i === 0);
        return (
          <span
            key={i}
            className={cn("[grid-area:1/1]", !visible && "opacity-0", toggled && (visible ? "icon-in" : "icon-out"))}
          >
            {icon}
          </span>
        );
      })}
    </span>
  );
}
