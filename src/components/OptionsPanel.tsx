import { useRef } from "react";
import type { Car, CarOption } from "../domain/types.ts";
import { presets } from "../domain/presets.ts";
import { activePreset, containedByMap } from "../domain/options.ts";
import { optionSectionRows, type OptionRow } from "../domain/sections.ts";
import { formatEUR } from "../domain/format.ts";
import {
  selectedCar,
  selectedOptions,
  useStore,
  useTransitionDispatch,
} from "../store/store.tsx";
import { useTilt } from "./useTilt.ts";
import { Button } from "./ui/Button.tsx";
import { Badge } from "./ui/Badge.tsx";

function previewImage(car: Car, activePresetId: string | null): string {
  const imgs = car.images || {};
  const key = (activePresetId || "recommended") as keyof typeof imgs;
  return imgs[key] || imgs.recommended || imgs.full || imgs.required || "";
}

function previewLabel(activePresetId: string | null): string {
  const preset = presets.find((p) => p.id === activePresetId);
  return preset ? preset.label : "Custom build";
}

function previewCropWidth(car: Car): string {
  const raw = car.cropWidth;
  if (raw == null) return "130%";
  return typeof raw === "number" ? raw + "%" : raw;
}

const PRESET_KEY: Record<string, string> = {
  required: "1",
  recommended: "2",
  full: "3",
};

function OptionRowView({
  option,
  selectedIds,
  containedBy,
}: {
  option: CarOption;
  selectedIds: Set<string>;
  containedBy: Record<string, string>;
}) {
  const { dispatch } = useStore();
  const isContained = option.name in containedBy;
  const isLocked = !!option.required || option.price === 0 || isContained;
  const isSelected = selectedIds.has(option.id) || isContained;

  const wrapCls =
    (isSelected
      ? "border-blue-500 bg-blue-50/30"
      : "border-gray-100 hover:bg-gray-50") +
    " " +
    (isLocked ? "cursor-not-allowed" : "cursor-pointer");

  let badgeRight;
  if (isContained) {
    badgeRight = (
      <Badge tone="green" className="normal-case self-start sm:self-auto">
        Sisaldub: {containedBy[option.name]}
      </Badge>
    );
  } else if (option.price > 0) {
    badgeRight = (
      <span className="text-gray-900 font-semibold whitespace-nowrap">
        +{formatEUR(option.price)}
      </span>
    );
  } else {
    badgeRight = (
      <Badge tone="green" uppercase className="self-start sm:self-auto">
        Included
      </Badge>
    );
  }

  let namePill = null;
  if (option.required) {
    namePill = (
      <Badge tone="amber" uppercase>
        Required by dealer
      </Badge>
    );
  } else if (option.recommended && option.price > 0 && !isContained) {
    namePill = (
      <Badge tone="blue" uppercase>
        Recommended
      </Badge>
    );
  }

  return (
    <label
      className={
        "flex items-center p-4 border rounded-xl transition-all duration-200 " +
        wrapCls
      }
    >
      <input
        type="checkbox"
        checked={isSelected}
        disabled={isLocked}
        onChange={(e) =>
          dispatch({
            type: "toggleOption",
            optionId: option.id,
            checked: e.target.checked,
          })
        }
        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      />
      <div className="ml-3 sm:ml-4 flex-1 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-2">
        <span className="flex flex-col gap-0.5">
          <span className="text-gray-700 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
            {option.name} {namePill}
          </span>
          {option.description && (
            <span className="text-xs sm:text-sm text-gray-500 font-normal leading-snug">
              {option.description}
            </span>
          )}
        </span>
        {badgeRight}
      </div>
    </label>
  );
}

function GroupRowView({
  row,
  selected,
}: {
  row: Extract<OptionRow, { type: "group" }>;
  selected: CarOption[];
}) {
  const { dispatch } = useStore();
  const chosen = selected.find((o) => o.group === row.group);
  const wrapCls = chosen ? "border-blue-500 bg-blue-50/30" : "border-gray-100";

  let priceBadge = null;
  if (chosen) {
    priceBadge =
      chosen.price > 0 ? (
        <span className="text-gray-900 font-semibold">
          +{formatEUR(chosen.price)}
        </span>
      ) : (
        <Badge tone="green" uppercase>
          Included
        </Badge>
      );
  }

  return (
    <div className={"p-4 border rounded-xl transition-all duration-200 " + wrapCls}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-gray-700 font-medium flex items-center gap-2">
          {row.label}
          {row.required ? (
            <Badge tone="amber" uppercase>
              Required by dealer
            </Badge>
          ) : (
            <Badge tone="purple" uppercase>
              Choose one
            </Badge>
          )}
        </span>
        {priceBadge}
      </div>
      <select
        value={chosen ? chosen.name : ""}
        onChange={(e) =>
          dispatch({
            type: "setGroupOption",
            group: row.group,
            optionName: e.target.value,
          })
        }
        className="block w-full px-4 py-2.5 text-base text-gray-900 border border-gray-300 rounded-lg bg-gray-50 focus:ring-blue-500 focus:border-blue-500 transition-colors"
      >
        {!row.required && <option value="">{row.defaultLabel}</option>}
        {row.options.map((opt) => (
          <option key={opt.id} value={opt.name}>
            {opt.name}
            {opt.price > 0 ? " (+" + formatEUR(opt.price) + ")" : " (Included)"}
          </option>
        ))}
      </select>
      {chosen && chosen.description && (
        <p className="mt-2 text-xs sm:text-sm text-gray-500 leading-snug">
          {chosen.description}
        </p>
      )}
    </div>
  );
}

function Preview({ car, active }: { car: Car; active: string | null }) {
  const { state, dispatch } = useStore();
  const previewRef = useRef<HTMLDivElement>(null);
  useTilt(previewRef);
  const previewSrc = previewImage(car, active);
  const failed = !!state.failedImages[previewSrc];

  // Center-anchored cars need the oversize img element itself centered on the
  // container, otherwise cropWidth > 100 crops only the right side.
  const anchor = car.cropAnchor || "left";
  const centerAnchored = anchor === "center";
  const imgStyle: React.CSSProperties = centerAnchored
    ? {
        width: previewCropWidth(car),
        left: "50%",
        transform: "translateX(-50%)",
        objectPosition: "center",
      }
    : { width: previewCropWidth(car), objectPosition: anchor };
  const imgPosCls = centerAnchored
    ? "absolute top-0 h-full max-w-none object-cover"
    : "absolute inset-0 h-full w-full max-w-none object-cover";

  const hasImage = !!previewSrc && !failed;
  // view-transition-name sits on this clipped box, not the tilting stage: a
  // named element's snapshot includes overflowing descendants, so naming the
  // stage would show the full oversize (cropWidth) image during the fade.
  return (
    <div
      ref={previewRef}
      className="relative mb-5 rounded-xl overflow-hidden border border-gray-200 studio-backdrop aspect-[16/9] perspective-[900px] [view-transition-name:preview]"
    >
      {/* Tilt goes on this stage, not the <img>: center-anchored cars already
          use the img's own transform for translateX(-50%). */}
      <div className="absolute inset-0 tilt-stage">
        {hasImage && (
          <div
            aria-hidden="true"
            className="absolute left-[12%] right-[12%] bottom-[4%] h-[16%] floor-shadow"
          />
        )}
        {hasImage ? (
          <img
            data-vt-await
            src={previewSrc}
            alt={car.name + " — " + previewLabel(active)}
            className={imgPosCls}
            style={imgStyle}
            onError={() => dispatch({ type: "setImageFailed", src: previewSrc })}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
            <svg
              className="w-12 h-12 mb-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M3 13l2-5a2 2 0 011.9-1.4h10.2A2 2 0 0119 8l2 5m-18 0v4a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-4m-18 0h18M6.5 13.5h.01M17.5 13.5h.01"
              />
            </svg>
            <span className="text-sm font-medium">{car.name}</span>
            <span className="text-xs">Image coming soon</span>
          </div>
        )}
      </div>
      <span className="absolute top-3 left-3 bg-black/60 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
        {previewLabel(active)}
      </span>
    </div>
  );
}

export function OptionsPanel() {
  const { state } = useStore();
  const transitionDispatch = useTransitionDispatch();
  const car = selectedCar(state);
  const selected = selectedOptions(state);
  const containedBy = containedByMap(selected);
  const active = activePreset(car, state.selectedOptionIds, presets);
  const sections = optionSectionRows(car);
  const noOptions = !car.options || car.options.length === 0;

  return (
    <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center">
          <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold mr-3">
            2
          </div>
          <h2 className="text-xl font-semibold text-gray-800">
            Configure Options
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <Button
              key={preset.id}
              size="md"
              active={active === preset.id}
              onClick={() =>
                transitionDispatch({ type: "applyPreset", presetId: preset.id })
              }
              title={"Shortcut: " + (PRESET_KEY[preset.id] || "")}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <Preview car={car} active={active} />

      <div className="space-y-6">
        {sections.map((section) => (
          <div key={section.id}>
            <div className="flex items-baseline gap-2 mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wide text-gray-500">
                {section.label}
              </h3>
              {section.sublabel && (
                <span className="text-xs text-gray-400">{section.sublabel}</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3">
              {section.rows.map((row) =>
                row.type === "option" ? (
                  <OptionRowView
                    key={row.key}
                    option={row.option}
                    selectedIds={state.selectedOptionIds}
                    containedBy={containedBy}
                  />
                ) : (
                  <GroupRowView key={row.key} row={row} selected={selected} />
                ),
              )}
            </div>
          </div>
        ))}
      </div>

      {noOptions && (
        <div className="text-gray-500 italic p-4 bg-gray-50 rounded-lg text-center">
          No additional options available for this model.
        </div>
      )}
    </div>
  );
}
