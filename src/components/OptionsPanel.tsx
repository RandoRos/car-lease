import type { Car, CarOption } from "../domain/types.ts";
import { presets } from "../domain/presets.ts";
import { activePreset, containedByMap } from "../domain/options.ts";
import { optionSectionRows, type OptionRow } from "../domain/sections.ts";
import { formatEUR } from "../domain/format.ts";
import { selectedCar, selectedOptions, useStore } from "../store/store.tsx";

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
      <span className="bg-green-100 text-green-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full normal-case self-start sm:self-auto whitespace-nowrap">
        Sisaldub: {containedBy[option.name]}
      </span>
    );
  } else if (option.price > 0) {
    badgeRight = (
      <span className="text-gray-900 font-semibold whitespace-nowrap">
        +{formatEUR(option.price)}
      </span>
    );
  } else {
    badgeRight = (
      <span className="bg-green-100 text-green-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase self-start sm:self-auto">
        Included
      </span>
    );
  }

  let namePill = null;
  if (option.required) {
    namePill = (
      <span className="bg-amber-100 text-amber-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase">
        Required by dealer
      </span>
    );
  } else if (option.recommended && option.price > 0 && !isContained) {
    namePill = (
      <span className="bg-blue-100 text-blue-800 text-[10px] sm:text-xs font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full uppercase">
        Recommended
      </span>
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
        <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">
          Included
        </span>
      );
  }

  return (
    <div className={"p-4 border rounded-xl transition-all duration-200 " + wrapCls}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-gray-700 font-medium flex items-center gap-2">
          {row.label}
          {row.required ? (
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">
              Required by dealer
            </span>
          ) : (
            <span className="bg-purple-100 text-purple-800 text-xs font-bold px-2.5 py-1 rounded-full uppercase">
              Choose one
            </span>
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

  return (
    <div className="relative mb-5 rounded-xl overflow-hidden border border-gray-200 bg-gradient-to-br from-gray-50 to-gray-100 aspect-[16/9]">
      {previewSrc && !failed ? (
        <img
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
      <span className="absolute top-3 left-3 bg-black/60 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
        {previewLabel(active)}
      </span>
    </div>
  );
}

export function OptionsPanel() {
  const { state, dispatch } = useStore();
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
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                dispatch({ type: "applyPreset", presetId: preset.id })
              }
              title={"Shortcut: " + (PRESET_KEY[preset.id] || "")}
              className={
                "px-3.5 py-1.5 text-sm font-semibold rounded-full border transition-all duration-200 " +
                (active === preset.id
                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-400 hover:text-blue-600")
              }
            >
              {preset.label}
            </button>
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
