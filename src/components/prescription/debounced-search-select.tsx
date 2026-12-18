import React, { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "../ui/input";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { matchesMediaQuery, useMediaQuery } from "@/hooks/use-media-query";
import { useAvailableHeightBelow } from "@/hooks/use-available-height";

// How many results to render per scroll page. All matches stay reachable by
// scrolling; only this many are mounted at a time.
const RESULT_PAGE_SIZE = 50;

// The viewports where the results get the whole screen rather than a dropdown's worth of it.
// Matches the one the prescription editors use to decide on a sheet.
const PHONE_RESULTS_VIEWPORT = "(max-width: 767px), (max-height: 500px)";

// -----------------------------
// Types
// -----------------------------
export type Option = {
    label: string;
    value: string;
    icd_code?: string;
    trade_name?: string;
    generic_name?: string;
    dosage_form?: string;
    strength?: string;
};

interface Props {
    value: Option | null;
    onChange: (option: Option | null) => void;
    fetchOptions: (query: string) => Promise<Option[]>;
    placeholder?: string;
    debounceTime?: number;
    minLength?: number;
    queryKeyBase: string | unknown[]
}

// -----------------------------
// Component
// -----------------------------
export default function DebouncedSearchSelect({
    value,
    onChange,
    fetchOptions,
    placeholder = "Search...",
    debounceTime = 400,
    minLength = 2,
    queryKeyBase,
}: Props) {

    const [inputValue, setInputValue] = useState(value?.label || "");
    const [isOpen, setIsOpen] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(-1);
    const [visibleCount, setVisibleCount] = useState(RESULT_PAGE_SIZE);

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const listboxId = useId();

    const debouncedQuery = useDebouncedValue(inputValue, debounceTime);

    // On a phone the field sits inside the edit sheet's own scroll area, which clips the
    // results to whatever room is left below the field — often two or three rows. Lifting the
    // field to the top of that area first hands the whole sheet to the results.
    const revealResults = () => {
        setIsOpen(true);
        if (!matchesMediaQuery(PHONE_RESULTS_VIEWPORT)) return;
        containerRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    };

    const isPhone = useMediaQuery(PHONE_RESULTS_VIEWPORT);
    const resultsHeight = useAvailableHeightBelow(inputRef, isOpen && isPhone);

    const { data: options = [], isFetching } = useQuery({
        queryKey: [...queryKeyBase, debouncedQuery],
        queryFn: () => fetchOptions(debouncedQuery),
        enabled: debouncedQuery.length >= minLength,
        staleTime: 1000 * 60,
    });

    // Close on outside tap. `pointerdown` rather than `mousedown`, because iOS Safari fires
    // no mouse event when a tap lands on plain, non-interactive markup.
    useEffect(() => {
        const handlePointerOutside = (e: PointerEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("pointerdown", handlePointerOutside);
        return () => document.removeEventListener("pointerdown", handlePointerOutside);
    }, []);

    // Reset highlight and the visible window whenever the result set changes
    useEffect(() => {
        setHighlightIndex(-1);
        setVisibleCount(RESULT_PAGE_SIZE);
    }, [options]);

    // Grow the rendered slice as the user scrolls near the bottom, so every match
    // is reachable while the DOM stays light.
    const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollHeight - el.scrollTop - el.clientHeight < 40 && visibleCount < options.length) {
            setVisibleCount(prev => prev + RESULT_PAGE_SIZE);
        }
    };

    const visibleOptions = options.slice(0, visibleCount);

    const handleSelect = (option: Option) => {
        onChange(option);
        setInputValue(option.label);
        setIsOpen(false);
    };

    const handleAdd = () => {

        if (inputValue?.length === 0) return;

        handleSelect({
            label: inputValue,
            value: inputValue,
        })
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!isOpen) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightIndex((prev) => {
                const next = Math.min(prev + 1, options.length - 1);
                if (next >= visibleCount) setVisibleCount(visibleCount + RESULT_PAGE_SIZE);
                return next;
            });
        }

        if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightIndex((prev) => Math.max(prev - 1, 0));
        }

        if (e.key === "Enter") {
            e.preventDefault();
            if (highlightIndex >= 0) {
                handleSelect(options[highlightIndex]);
            } else if (inputValue.length > 0) {
                handleAdd();
            }
        }

        if (e.key === "Escape") {
            setIsOpen(false);
        }
    };

    return (
        <div ref={containerRef} className="relative w-full">
            <Input
                ref={inputRef}
                value={inputValue}
                onChange={(e) => {
                    setInputValue(e.target.value);
                    revealResults();
                }}
                onFocus={revealResults}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                // A phone keyboard would otherwise capitalise and "correct" brand names into
                // ordinary words. text-base below `sm` keeps iOS Safari from zooming the page in.
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="search"
                role="combobox"
                aria-expanded={isOpen}
                aria-controls={listboxId}
                aria-autocomplete="list"
                className="w-full h-11 sm:h-10 px-3 text-base sm:text-sm border border-slate-300 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />

            {isOpen && (
                <div
                    id={listboxId}
                    role="listbox"
                    onScroll={handleScroll}
                    // Phone: in flow and tall, so the results own the sheet the field was
                    // lifted to the top of, instead of being clipped to a few rows by it.
                    // Desktop: the familiar dropdown, roughly ten results deep, capped against
                    // the viewport because it only ever opens downwards.
                    // `overscroll-contain` keeps a flick inside the results.
                    style={resultsHeight ? { maxHeight: resultsHeight } : undefined}
                    className="relative z-20 mt-1 max-h-[70svh] w-full overflow-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:max-h-[min(22rem,60vh)]"
                >


                    {inputValue?.length > 0 && (
                        <div
                            role="option"
                            aria-selected={false}
                            onClick={() => handleAdd()}
                            className={`flex min-h-11 sm:min-h-0 items-center px-3 py-3 sm:py-2 text-base sm:text-sm cursor-pointer hover:bg-slate-100 italic text-brand-700`}
                        >
                            Add "{inputValue}"
                        </div>
                    )}

                    {isFetching && (
                        <div className="px-3 py-2 text-xs text-slate-500">Loading...</div>
                    )}

                    {!isFetching && options.length === 0 && debouncedQuery.length >= minLength && (
                        <div className="px-3 py-2 text-xs text-slate-500">No results</div>
                    )}

                    {visibleOptions.map((option, index) => (
                        // `onClick`, not `onMouseDown`: a finger that starts on a result and
                        // drags to scroll the list must scroll it, not pick that medicine.
                        <div
                            key={index}
                            role="option"
                            aria-selected={index === highlightIndex}
                            onClick={() => handleSelect(option)}
                            className={`min-h-11 sm:min-h-0 px-3 py-3 sm:py-2 text-base sm:text-sm cursor-pointer ${index === highlightIndex
                                ? "bg-brand-50 text-brand-800"
                                : "hover:bg-slate-100 text-slate-700"
                                }`}
                        >
                            {option.trade_name ? (
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="font-bold">{option.trade_name}</span>
                                        {option.generic_name && <span className="text-slate-500 text-xs ml-1">({option.generic_name})</span>}
                                    </div>
                                    {option.dosage_form && (
                                        <span className="shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded bg-brand-50 text-brand-600 border border-brand-100">
                                            {option.dosage_form}
                                        </span>
                                    )}
                                </div>
                            ) : option.icd_code ? (
                                <div className="flex items-start justify-between gap-2">
                                    <span>{option.label}</span>
                                    <span className="shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-100">
                                        {option.icd_code}
                                    </span>
                                </div>
                            ) : (
                                option.label
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// -----------------------------
// Usage Example
// -----------------------------
/*
const fetchUsers = async (query: string): Promise<Option[]> => {
  const res = await fetch(`/api/users?q=${query}`);
  const data = await res.json();
  return data.map((u: any) => ({ label: u.name, value: u.id }));
};

<DebouncedSearchSelect
  value={selectedUser}
  onChange={setSelectedUser}
  fetchOptions={fetchUsers}
  queryKeyBase={"user-search"}
/>
*/
