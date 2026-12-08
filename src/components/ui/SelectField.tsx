"use client";

import { forwardRef, useEffect, useState } from "react";
import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useSmoothScroll } from "@/components/ui/SmoothScrollProvider";

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

interface SelectFieldProps {
  id: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  compact?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

// One visual and interaction contract for enquiry forms and showroom controls.
// Radix owns focus, keyboard/typeahead, touch, and native form participation.
const SelectField = forwardRef<HTMLButtonElement, SelectFieldProps>(function SelectField({
  id, name, value, onValueChange, options, placeholder = "Select an option",
  disabled, required, compact, ...ariaProps
}, ref) {
  const [open, setOpen] = useState(false);
  const smoothScroll = useSmoothScroll();

  useEffect(() => {
    if (!open) return;
    const lenis = smoothScroll?.current;
    if (!lenis || lenis.isStopped) return;
    lenis.stop();
    return () => { lenis.start(); };
  }, [open, smoothScroll]);

  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  const groups = Array.from(new Set(options.map((option) => option.group || "")));
  const renderOption = (option: SelectOption) => (
    <Select.Item key={option.value} value={option.value} disabled={option.disabled}
      className="site-select-option" textValue={option.label}>
      <Select.ItemText>{option.label}</Select.ItemText>
      <Select.ItemIndicator className="site-select-check"><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
    </Select.Item>
  );

  return (
    <Select.Root name={name} value={value} onValueChange={onValueChange}
      open={open} onOpenChange={setOpen} disabled={disabled} required={required}>
      <Select.Trigger ref={ref} id={id} {...ariaProps}
        className={`input-control site-select-trigger${compact ? " site-select-compact" : ""}`}>
        <Select.Value placeholder={placeholder} />
        <Select.Icon className="site-select-chevron"><ChevronDown size={18} aria-hidden="true" /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="site-select-content" data-site-style={compact ? undefined : "content"} position="popper" sideOffset={6}
          collisionPadding={12} align="start" data-lenis-prevent>
          <Select.ScrollUpButton className="site-select-scroll"><ChevronUp size={16} aria-hidden="true" /></Select.ScrollUpButton>
          <Select.Viewport className="site-select-viewport">
            {groups.map((group) => group ? (
              <Select.Group key={group}>
                <Select.Label className="site-select-label">{group}</Select.Label>
                {options.filter((option) => option.group === group).map(renderOption)}
              </Select.Group>
            ) : options.filter((option) => !option.group).map(renderOption))}
          </Select.Viewport>
          <Select.ScrollDownButton className="site-select-scroll"><ChevronDown size={16} aria-hidden="true" /></Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
});

export default SelectField;
