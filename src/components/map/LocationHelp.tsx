"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";
import { X } from "lucide-react";
import { MobileSheet } from "@/components/ui/mobile-sheet";
import { Button } from "@/components/ui/button";
import { useLang } from "@/context/LangContext";
import { locationHelpKey, type LocateReason } from "@/lib/locate";
import { useIsPhone } from "@/lib/useIsPhone";

interface LocationHelpProps {
  open: boolean;
  reason: LocateReason;
  onClose: () => void;
  onClosed?: () => void;
  onRetry: () => void;
  locating: boolean;
  onEnterAddress: () => void;
  onPick?: () => void;
}

export function LocationHelp({ open, reason, onClose, onClosed, onRetry, locating, onEnterAddress, onPick }: LocationHelpProps) {
  const { t } = useLang();
  const isPhone = useIsPhone();
  const afterClose = useRef<(() => void) | null>(null);
  const finishClose = (next: boolean) => {
    if (next) return;
    const action = afterClose.current;
    afterClose.current = null;
    onClosed?.();
    action?.();
  };
  const closeThen = (action: () => void) => {
    afterClose.current = action;
    onClose();
  };
  const platform = typeof navigator === "undefined" ? "desktop" : locationHelpKey(navigator.userAgent, navigator.maxTouchPoints);
  const title = t(({ denied: "locationHelp.title", unavailable: "map.geoError", unsupported: "map.geoUnavailable" } as const)[reason]);
  const content = (
    <div className="space-y-4 text-sm">
      <p>{t("locationHelp.why")}</p>
      {reason === "denied" && <p className="text-muted-foreground">{t("locationHelp.prompt")}</p>}
      {reason !== "unsupported" && (
        <ol className="list-decimal space-y-3 pl-5">
          {(["step1", "step2", "step3"] as const).map((step) => <li key={step}>{t(`locationHelp.${platform}.${step}`)}</li>)}
        </ol>
      )}
    </div>
  );
  const actions = (
    <div className="flex flex-col gap-2">
      {reason !== "unsupported" && <Button onClick={onRetry} disabled={locating} className="phone-press min-h-12 w-full text-sm">{t("locationHelp.tryAgain")}</Button>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => closeThen(onEnterAddress)} className="phone-press min-h-11 flex-1 text-sm">{t("locationHelp.enterAddress")}</Button>
        {onPick && <Button variant="outline" onClick={() => closeThen(onPick)} className="phone-press min-h-11 flex-1 text-sm">{t("nearest.pickOnMap")}</Button>}
      </div>
    </div>
  );

  if (isPhone) return (
    <MobileSheet open={open} onClose={onClose} title={title} footer={actions} onOpenChangeComplete={finishClose}>
      {content}
    </MobileSheet>
  );
  return (
    <Dialog.Root open={open} onOpenChangeComplete={finishClose} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/40 transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-[61] flex max-h-[85dvh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-background p-6 shadow-2xl transition-opacity data-starting-style:opacity-0 data-ending-style:opacity-0">
          <div className="flex items-start gap-3">
            <Dialog.Title className="heading flex-1 text-lg">{title}</Dialog.Title>
            <Dialog.Close aria-label={t("common.close")} className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted"><X className="size-5" /></Dialog.Close>
          </div>
          {content}
          {actions}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
