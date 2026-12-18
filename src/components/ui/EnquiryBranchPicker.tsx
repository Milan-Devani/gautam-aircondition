"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { businessConfig } from "@/data/business";
import { getEnquiryBranch, hasBranchCoordinates, nearestEnquiryBranch, type BranchId, type BranchSelection, type EnquiryLocation } from "@/lib/branch-routing";
import { useSmoothScroll } from "@/components/ui/SmoothScrollProvider";
import SelectField from "@/components/ui/SelectField";

const promptKey = "gautam-branch-prompt-seen";

export default function EnquiryBranchPicker({ value, onChange, disabled }: {
  value: BranchSelection | null;
  onChange: (value: BranchSelection) => void;
  disabled: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const select = useRef<HTMLButtonElement>(null);
  const mounted = useRef(false);
  const busy = useRef(false);
  const cancelDialog = useRef<(() => void) | null>(null);
  const [locating, setLocating] = useState(false);
  const [notice, setNotice] = useState("");
  const scroll = useSmoothScroll();
  const branch = getEnquiryBranch(value?.branchId);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; cancelDialog.current?.(); };
  }, []);

  const findBranch = useCallback(async () => {
    if (busy.current || disabled) return;
    busy.current = true;
    setLocating(true);
    let resumeScroll: (() => void) | undefined;
    let chooseManually = false;
    try {
      try { sessionStorage.setItem(promptKey, "1"); } catch { /* Storage can be disabled. */ }
      const Swal = (await import("sweetalert2")).default;
      if (!mounted.current) return;
      const lenis = scroll?.current;
      if (lenis && !lenis.isStopped) { lenis.stop(); resumeScroll = () => lenis.start(); }
      cancelDialog.current = () => { Swal.close(); resumeScroll?.(); };
      const ready = hasBranchCoordinates() && Boolean(navigator.geolocation) && window.isSecureContext;
      const result = await Swal.fire({
        title: "Find your nearest branch",
        text: ready
          ? "Allow location access to match your enquiry with Ankleshwar or Bharuch. We use it only for branch selection; you can also choose a branch yourself."
          : "Choose Ankleshwar or Bharuch for your enquiry. Automatic location matching is unavailable on this device right now.",
        icon: "question",
        showConfirmButton: ready,
        confirmButtonText: "Use my location",
        showDenyButton: true,
        denyButtonText: "Choose manually",
        showCancelButton: true,
        cancelButtonText: "Not now",
        focusCancel: true,
        heightAuto: false,
        scrollbarPadding: false,
        customClass: { popup: "branch-location-dialog" },
        showClass: { popup: "branch-dialog-show" }, hideClass: { popup: "branch-dialog-hide" },
        allowOutsideClick: () => !Swal.isLoading(),
        showLoaderOnConfirm: true,
        preConfirm: async (): Promise<EnquiryLocation | null> => {
          try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: false, timeout: 10000, maximumAge: 60000,
              });
            });
            return { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy };
          } catch {
            return null;
          }
        },
      });
      if (!mounted.current) return;
      if (result.isDenied) chooseManually = true;
      if (result.isConfirmed) {
        const location = result.value as EnquiryLocation | null;
        const match = location ? nearestEnquiryBranch(location) : null;
        if (match && !match.needsManualChoice && location) {
          onChange({ branchId: match.branch.id as BranchId, routingMode: "nearest", location });
          setNotice(`Nearest branch selected: ${match.branch.city}. You can change it below.`);
        } else {
          chooseManually = true;
          setNotice(location
            ? "We could not confidently choose the nearest branch. Please select your preferred team below."
            : "Location was unavailable or permission was declined. Please choose your branch below.");
        }
      }
    } catch {
      chooseManually = true;
      if (mounted.current) setNotice("Please choose your branch below. Location matching is unavailable right now.");
    } finally {
      cancelDialog.current = null;
      resumeScroll?.();
      busy.current = false;
      if (mounted.current) {
        setLocating(false);
        if (chooseManually) requestAnimationFrame(() => select.current?.focus());
      }
    }
  }, [disabled, onChange, scroll]);

  useEffect(() => {
    if (!root.current || value || disabled) return;
    try { if (sessionStorage.getItem(promptKey)) return; } catch { /* Use observer once. */ }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void findBranch();
    }, { threshold: 0.5 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [disabled, findBranch, value]);

  return (
    <div ref={root} className="rounded-card border border-rule bg-paper-2 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <label htmlFor="enquiry-branch" className="inline-flex items-center gap-2 text-sm font-medium text-ink">
          <MapPin className="h-4 w-4" aria-hidden="true" /> Your enquiry branch
        </label>
        <button type="button" onClick={() => void findBranch()} disabled={disabled || locating}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent underline underline-offset-4 disabled:opacity-50">
          <LocateFixed className="h-4 w-4" aria-hidden="true" />
          {locating ? "Choosing branch…" : "Find nearest branch"}
        </button>
      </div>
      <SelectField ref={select} id="enquiry-branch" name="branchId" required disabled={disabled || locating}
        value={value?.branchId || ""} aria-describedby="branch-destination"
        placeholder="Select Ankleshwar or Bharuch"
        options={businessConfig.branches.map((item) => ({ value: item.id, label: item.name }))}
        onValueChange={(branchId) => {
          const selected = getEnquiryBranch(branchId);
          if (selected) { onChange({ branchId: selected.id as BranchId, routingMode: "manual" }); setNotice(""); }
        }} />
      <div id="branch-destination" aria-live="polite" className="mt-3 space-y-1 text-sm text-ink-2 break-words">
        {notice && <p>{notice}</p>}
        {branch ? <>
          <p className="font-medium text-ink">Enquiry destination: {branch.name}</p>
          <p>Email: {branch.email}</p>
          <p>WhatsApp: +{branch.whatsappNumber.replace(/^(91)(\d{5})(\d{5})$/, "$1 $2 $3")}</p>
        </> : <p>Choose the team to contact on WhatsApp. Location access is optional.</p>}
      </div>
    </div>
  );
}
