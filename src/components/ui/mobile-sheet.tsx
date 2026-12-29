"use client";

import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useLang } from "@/context/LangContext";
import { useIsPhone } from "@/lib/useIsPhone";

interface MobileSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  header?: ReactNode;
  hideTitle?: boolean;
  accentColor?: string;
  finalFocus?: Drawer.Popup.Props["finalFocus"];
  onOpenChangeComplete?: (open: boolean) => void;
}

export function MobileSheet({
  open, onClose, title, children, footer, header, hideTitle, accentColor,
  finalFocus, onOpenChangeComplete,
}: MobileSheetProps) {
  const isPhone = useIsPhone();
  const { t } = useLang();

  // Rotating to md mid-close unmounts the drawer before it reports closing, so report it here.
  const latest = useRef({ open, onOpenChangeComplete });
  useEffect(() => { latest.current = { open, onOpenChangeComplete }; });
  useEffect(() => {
    if (!isPhone) return;
    return () => { if (!latest.current.open) latest.current.onOpenChangeComplete?.(false); };
  }, [isPhone]);

  // Unmount at md: even a closing modal must not retain focus or scroll locks there.
  if (!isPhone) return null;

  return (
    <Drawer.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}
      onOpenChangeComplete={onOpenChangeComplete} swipeDirection="down">
      <Drawer.Portal>
        <Drawer.Backdrop className="mobile-sheet-backdrop fixed inset-0 z-[60] bg-black/40" />
        <Drawer.Viewport className="fixed inset-0 z-[61] flex items-end">
          <Drawer.Popup finalFocus={finalFocus}
            className="mobile-sheet flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-border bg-background shadow-2xl">
            {accentColor && <div className="h-1 w-full shrink-0" style={{ backgroundColor: accentColor }} />}
            <div className="shrink-0">
              <div className="flex h-6 items-center justify-center" aria-hidden="true">
                <div className="h-1 w-10 rounded-full bg-muted-foreground/40" />
              </div>
              <div className="flex items-start gap-3 border-b border-border px-4 pb-3">
                <div className="min-w-0 flex-1 pt-2">
                  <Drawer.Title className={hideTitle ? "sr-only" : "heading text-base font-bold"}>{title}</Drawer.Title>
                  {header}
                </div>
                <Drawer.Close aria-label={t("common.close")}
                  className="phone-press flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted">
                  <X className="size-5 text-muted-foreground" />
                </Drawer.Close>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 scroll-clean">
              {children}
            </div>
            {footer && <div className="shrink-0 border-t border-border px-4 pt-3 pb-4">{footer}</div>}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
