"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Locate, MapPin, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useLang } from "@/context/LangContext";
import { useCity } from "@/context/useCity";
import { ALL_MATERIALS, MATERIALS } from "@/lib/constants";
import { daysSinceConfirmed, isFresh } from "@/lib/freshness";
import {
  asksDrinkContainer,
  decide,
  materialsFor,
  type Decision,
  type WasteClass,
} from "@/lib/classify";
import { classifyPhoto, loadWasteModel } from "@/lib/wasteModel";
import { binForClass, binForMaterial, type Bin } from "@/lib/bins";
import { formatDistance, type NearbyLocation } from "@/lib/geo";
import { cn } from "@/lib/utils";
import type { MaterialType } from "@/types";

type Step =
  | { name: "idle" }
  | { name: "working"; modelReady: boolean }
  | { name: "result"; decision: Decision }
  | { name: "drink"; cls: WasteClass }
  | { name: "pickMaterial" }
  | { name: "done"; materials: MaterialType[]; bin: Bin };

interface WhatIsThisProps {
  hideTitle?: boolean;
  hasOrigin: boolean;
  target: NearbyLocation | null;
  onApply: (materials: MaterialType[]) => void;
  onReset: () => void;
  onLocate: () => void;
  onShow: () => void;
}

const chip =
  "phone-press min-h-11 md:min-h-0 text-sm md:text-[12px] md:leading-normal px-2.5 py-1.5 rounded-lg border border-border text-foreground hover:border-accent/50 hover:bg-muted transition-colors";

export function WhatIsThis({ hideTitle = false, hasOrigin, target, onApply, onReset, onLocate, onShow }: WhatIsThisProps) {
  const { t, lang } = useLang();
  const seoul = useCity() === "seoul";
  const [step, setStep] = useState<Step>({ name: "idle" });
  const [preview, setPreview] = useState<string | null>(null);
  const [earlier, setEarlier] = useState<Bin[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const modelReady = useRef(false);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const classLabel = (cls: WasteClass) => t(`classify.classes.${cls}`);
  const percent = (p: number) => t("classify.sure", { percent: Math.round(p * 100) });

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    setStep({ name: "working", modelReady: modelReady.current });
    try {
      await loadWasteModel();
      modelReady.current = true;
    } catch {
      setStep({ name: "idle" });
      toast.error(t("classify.loadFailed"));
      return;
    }
    try {
      const { probs, threshold } = await classifyPhoto(file);
      setStep({ name: "result", decision: decide(probs, threshold) });
    } catch {
      setStep({ name: "idle" });
      toast.error(t("classify.readFailed"));
    }
  };

  const chooseClass = (cls: WasteClass) => {
    if (asksDrinkContainer(cls)) setStep({ name: "drink", cls });
    else finish(materialsFor(cls), binForClass(cls));
  };

  const finish = (materials: MaterialType[], bin: Bin) => {
    setStep({ name: "done", materials, bin });
    if (materials.length > 0) onApply(materials);
  };

  const binAnswer = (bin: Bin) => (
    <p className="text-[13px] md:text-[12px] text-muted-foreground">
      {t("classify.bin")}
      <span className="block text-[13px] font-semibold text-foreground">
        {t(seoul ? `seoul.bins.${bin}` : `bins.${bin}`)}
      </span>
      {seoul && <span className="block leading-relaxed text-foreground mt-1">{t(`seoul.rules.${bin}`)}</span>}
    </p>
  );

  const reset = () => {
    // keep the answer for a few photos in a row (a bag of mixed rubbish), most recent first
    if (step.name === "done") setEarlier((list) => [step.bin, ...list].slice(0, 5));
    setPreview(null);
    setStep({ name: "idle" });
    onReset();
  };

  return (
    <div>
      {!hideTitle && <p className="heading text-sm text-foreground mb-2">
        {t("classify.title")}
      </p>}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      {step.name === "idle" && (
        <>
          <p className="text-[13px] md:text-[11.5px] text-muted-foreground leading-relaxed mb-2">{t("classify.hint")}</p>
          <button
            onClick={() => inputRef.current?.click()}
            className="phone-press min-h-11 md:min-h-0 w-full flex items-center justify-center gap-1.5 text-sm md:text-[12.5px] md:leading-normal font-medium px-2 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          >
            <Camera className="w-4 h-4" />
            {t("classify.takePhoto")}
          </button>
          <p className="text-[13px] md:text-[11px] text-muted-foreground mt-1.5">{t("classify.privacy")}</p>
          {earlier.length > 0 && (
            <p className="text-[13px] md:text-[11px] text-muted-foreground mt-2">
              {t("classify.earlier")}{" "}
              {earlier.map((b) => t(seoul ? `seoul.bins.${b}` : `bins.${b}`)).join(" · ")}
            </p>
          )}
        </>
      )}

      {step.name !== "idle" && (
        <div className="flex gap-2.5 items-start">
          {preview && (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL, not optimisable
            <img src={preview} alt={t("classify.photoAlt")} className="w-14 h-14 rounded-lg object-cover shrink-0 border border-border" />
          )}
          <div className="min-w-0 flex-1" aria-live="polite">
            {step.name === "working" && (
              <p className="text-[13px] md:text-[12px] text-muted-foreground animate-pulse">
                {step.modelReady ? t("classify.analyzing") : t("classify.loading")}
              </p>
            )}

            {step.name === "result" && step.decision.kind === "confident" && (
              <>
                <p className="text-[13px] font-semibold text-foreground">
                  {t("classify.looksLike", { material: classLabel(step.decision.top.cls) })}
                </p>
                <p className="text-[13px] md:text-[11.5px] text-muted-foreground">{percent(step.decision.top.prob)}</p>
                <button
                  onClick={() => setStep({ name: "pickMaterial" })}
                  className="phone-press min-h-11 md:min-h-0 mt-1 text-sm md:text-[11px] md:leading-normal text-muted-foreground underline hover:text-foreground"
                >
                  {t("classify.notRight")}
                </button>
                {materialsFor(step.decision.top.cls).length === 0 ? (
                  <div className="mt-2">
                    {binAnswer(binForClass(step.decision.top.cls))}
                    {!seoul && <p className="text-[13px] md:text-[12px] text-foreground leading-relaxed mt-1">{t("classify.notAccepted")}</p>}
                  </div>
                ) : (
                  <button
                    onClick={() => step.decision.kind === "confident" && chooseClass(step.decision.top.cls)}
                    className={cn(chip, "mt-2 border-accent/50 text-accent")}
                  >
                    {t("classify.showPoints")}
                  </button>
                )}
              </>
            )}

            {step.name === "result" && step.decision.kind === "unsure" && (
              <>
                <p className="text-[13px] md:text-[12.5px] font-semibold text-foreground">{t("classify.unsure")}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {step.decision.options.map(({ cls, prob }) => (
                    <button key={cls} onClick={() => chooseClass(cls)} className={chip}>
                      {classLabel(cls)} <span className="text-muted-foreground">{Math.round(prob * 100)}%</span>
                    </button>
                  ))}
                  <button onClick={() => setStep({ name: "pickMaterial" })} className={cn(chip, "text-muted-foreground")}>
                    {t("classify.somethingElse")}
                  </button>
                </div>
              </>
            )}

            {step.name === "drink" && (
              <>
                <p className="text-[13px] md:text-[12.5px] font-semibold text-foreground">{t("classify.drinkQuestion")}</p>
                <div className="flex gap-1.5 mt-2">
                  <button onClick={() => finish(materialsFor(step.cls, true), binForClass(step.cls))} className={chip}>
                    {t("classify.yes")}
                  </button>
                  <button onClick={() => finish(materialsFor(step.cls), binForClass(step.cls))} className={chip}>
                    {t("classify.no")}
                  </button>
                </div>
              </>
            )}

            {step.name === "pickMaterial" && (
              <>
                <p className="text-[13px] md:text-[12.5px] font-semibold text-foreground">{t("classify.pickMaterial")}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {ALL_MATERIALS.map((m) => (
                    <button key={m} onClick={() => finish([m], binForMaterial(m))} className={chip}>
                      {MATERIALS[m].label[lang]}
                    </button>
                  ))}
                </div>
              </>
            )}

            {step.name === "done" && (
              <div className="text-[13px] md:text-[12px] text-foreground leading-relaxed">
                {binAnswer(step.bin)}
                {step.materials.length === 0 ? (
                  !seoul && <p className="mt-1">{t("classify.notAccepted")}</p>
                ) : (
                  <p className="mt-2">
                    {t("classify.showing", {
                      material: step.materials.map((m) => MATERIALS[m].label[lang]).join(", "),
                    })}
                  </p>
                )}
                {step.materials.length > 0 && !hasOrigin && (
                  <>
                    <p className="text-muted-foreground mt-1">{t("classify.setLocation")}</p>
                    <button onClick={onLocate} className={cn(chip, "mt-2 flex items-center gap-1.5")}>
                      <Locate className="w-3.5 h-3.5" />
                      {t("classify.useLocation")}
                    </button>
                  </>
                )}
                {step.materials.length > 0 && hasOrigin && !target && (
                  <p className="text-muted-foreground mt-1">{t(seoul ? "seoul.noPoint" : "map.noResults")}</p>
                )}
                {step.materials.length > 0 && target && (
                  <div className="mt-2 rounded-lg border border-accent/50 bg-accent/10 p-2">
                    <p className="text-[13px] md:text-[11px] text-muted-foreground">{t("classify.nearest")}</p>
                    <p className="font-semibold">
                      {target.location.name[lang]} · {formatDistance(target.distanceKm, lang)}
                    </p>
                    {!seoul && (
                      <p className="text-[11px] text-muted-foreground">
                        {isFresh(target.location)
                          ? t("classify.confirmedAgo").replace("{days}", String(daysSinceConfirmed(target.location)))
                          : t("classify.unconfirmed")}
                      </p>
                    )}
                    <button onClick={onShow} className={cn(chip, "mt-1.5 flex items-center gap-1.5")}>
                      <MapPin className="w-3.5 h-3.5" />
                      {t("classify.showOnMap")}
                    </button>
                  </div>
                )}
              </div>
            )}

            {step.name !== "working" && (
              <button
                onClick={reset}
                className="phone-press min-h-11 md:min-h-0 flex items-center gap-1 text-sm md:text-[11px] md:leading-normal text-muted-foreground hover:text-foreground mt-2"
              >
                <RotateCcw className="w-3 h-3" />
                {t("classify.another")}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
