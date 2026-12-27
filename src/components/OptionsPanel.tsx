import { useRef, type ReactNode } from "react";
import type { Car, CarOption } from "../domain/types.ts";
import { presets } from "../domain/presets.ts";
import { activePreset } from "../domain/options.ts";
import { noticeText, viewOf, type SelectionView } from "../domain/rules.ts";
import {
  groupOptionLabel,
  hasEstimatedPrices,
  optionState,
  type OptionState,
} from "../domain/optionState.ts";
import {
  optionSectionRows,
  type OptionRow,
  type SectionWithRows,
} from "../domain/sections.ts";
import { formatEUR } from "../domain/format.ts";
import {
  selectedCar,
  useStore,
  useTransitionDispatch,
} from "../store/store.tsx";
import { useTilt } from "./useTilt.ts";
import { Button } from "./ui/Button.tsx";
import { Badge } from "./ui/Badge.tsx";
import { Panel } from "./ui/Panel.tsx";
import { Select } from "./ui/Select.tsx";
import { Notice } from "./ui/Notice.tsx";
import { cn } from "./ui/cn.ts";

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

// A €0 option is either standard on this variant (the model marks it
// "included", #35) or a free row the dealer lists anyway.
function freeLabel(option: CarOption): string {
  return option.standard ? "Standard" : "Included";
}

const PRESET_KEY: Record<string, string> = {
  required: "1",
  recommended: "2",
  full: "3",
};

// The price column: "Sisaldub: <tier>", "+1 050,00 €" (with "Est." when
// converted from BMW.de) or the free label.
function PriceBadge({ option, st }: { option: CarOption; st: OptionState }) {
  if (st.bundledBy)
    return (
      <Badge tone="green" size="xs" className="normal-case">
        Sisaldub: {st.bundledBy}
      </Badge>
    );
  if (st.price.price > 0)
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-gray-900 font-semibold whitespace-nowrap">
        {st.estimated && (
          <Badge tone="gray" size="xs" uppercase>
            Est.
          </Badge>
        )}
        +{formatEUR(st.price.price)}
      </span>
    );
  return (
    <Badge tone="green" size="xs" uppercase>
      {freeLabel(option)}
    </Badge>
  );
}
function OptionRowView({
  option,
  view,
}: {
  option: CarOption;
  view: SelectionView;
}) {
  const { dispatch } = useStore();
  const st = optionState(option, view);
  const isContained = !!st.bundledBy;
  const isUnavailable = !!st.disabledReason;
  const isLocked =
    !!option.required || option.price === 0 || isContained || isUnavailable;
  const isSelected = view.selected.has(option.id) || isContained;
  const wrapCls =
    (isSelected
      ? "border-blue-500 bg-blue-50/30"
      : isUnavailable
        ? "border-gray-100 opacity-60"
        : "border-gray-100 hover:bg-gray-50") +
    " " +
    (isLocked ? "cursor-not-allowed" : "cursor-pointer");
  let namePill = null;
  if (option.required) {
    namePill = (
      <Badge tone="amber" size="xs" uppercase>
        Required by dealer
      </Badge>
    );
  } else if (option.recommended && option.price > 0 && !isContained) {
    namePill = (
      <Badge tone="blue" size="xs" uppercase>
        Recommended
      </Badge>
    );
  }
  // One dense line (checkbox, name, pill, price) and the description as a
  // muted second line. Not a title tooltip: touch and keyboard users never
  // see those. min-h-11 keeps a 44px touch target on phones.
  return (
    <label
      className={cn(
        "flex items-start gap-3 px-3 py-2 min-h-11 sm:min-h-0 border rounded-lg transition-all duration-200",
        wrapCls,
      )}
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
        className="w-4 h-4 mt-0.5 shrink-0 text-blue-600 rounded border-gray-300 focus:ring-blue-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm text-gray-700 font-medium">{option.name}</span>
          {namePill}
          <span className="ml-auto">
            <PriceBadge option={option} st={st} />
          </span>
        </span>
        {st.disabledReason && (
          <span className="block mt-0.5 text-xs font-medium text-amber-700 leading-snug">
            {st.disabledReason}
          </span>
        )}
        {st.priceHint && (
          <span className="block mt-0.5 text-xs text-gray-500 leading-snug">
            {st.priceHint}
          </span>
        )}
        {option.description && (
          <span className="block mt-0.5 text-xs text-gray-500 leading-snug">
            {option.description}
          </span>
        )}
      </span>
    </label>
  );
}
function GroupRowView({
  row,
  view,
}: {
  row: Extract<OptionRow, { type: "group" }>;
  view: SelectionView;
}) {
  const { dispatch } = useStore();
  // The user's pick, else the tier's bundled default ("Sisaldub").
  const chosen =
    row.options.find((o) => view.selected.has(o.id)) ||
    row.options.find((o) => view.fitted.has(o.id));
  const chosenState = chosen ? optionState(chosen, view) : null;
  const wrapCls = chosen ? "border-blue-500 bg-blue-50/30" : "border-gray-100";
  // The "none" entry only stands for "no extra": a group whose default is an
  // option (standard rims, bundled M rims) lists that option by name.
  const hasDefault =
    row.required || row.options.some((o) => o.price === 0 || view.fitted.has(o.id));
  return (
    <div className={cn("p-3 border rounded-lg transition-all duration-200", wrapCls)}>
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-1.5">
        <span className="text-sm text-gray-700 font-medium flex items-center gap-2">
          {row.label}
          {row.required ? (
            <Badge tone="amber" size="xs" uppercase>
              Required by dealer
            </Badge>
          ) : (
            <Badge tone="purple" size="xs" uppercase>
              Choose one
            </Badge>
          )}
        </span>
        {chosen && chosenState && <PriceBadge option={chosen} st={chosenState} />}
      </div>
      <Select
        size="sm"
        aria-label={row.label}
        value={chosen ? chosen.id : ""}
        onChange={(e) =>
          dispatch({
            type: "setGroupOption",
            group: row.group,
            optionId: e.target.value,
          })
        }
      >
        {!hasDefault && <option value="">{row.defaultLabel}</option>}
        {row.options.map((opt) => {
          const st = optionState(opt, view);
          return (
            <option key={opt.id} value={opt.id} disabled={!!st.disabledReason}>
              {groupOptionLabel(opt, st)}
            </option>
          );
        })}
      </Select>
      {chosenState?.priceHint && (
        <p className="mt-1 text-xs text-gray-500 leading-snug">
          {chosenState.priceHint}
        </p>
      )}
      {chosen && chosen.description && (
        <p className="mt-1 text-xs text-gray-500 leading-snug">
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
      className="relative rounded-xl overflow-hidden border border-gray-200 studio-backdrop aspect-[16/9] lg:max-h-[260px] perspective-[900px] [view-transition-name:preview]"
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
      <span className="absolute top-2 left-2 bg-black/60 text-white text-xs font-semibold px-2.5 py-1 rounded-full backdrop-blur-sm">
        {previewLabel(active)}
      </span>
    </div>
  );
}

function SectionView({
  section,
  columns,
  children,
}: {
  section: SectionWithRows;
  columns: 1 | 2;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline gap-2 mb-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">
          {section.label}
        </h3>
        {section.sublabel && (
          <span className="text-xs text-gray-400">{section.sublabel}</span>
        )}
      </div>
      <div
        className={cn(
          "grid grid-cols-1 gap-2",
          columns === 2 && "xl:grid-cols-2",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function OptionsPanel() {
  const { state, dispatch } = useStore();
  const transitionDispatch = useTransitionDispatch();
  const car = selectedCar(state);
  const view = viewOf(car, state.selectedOptionIds);
  const notice =
    state.selectionNotice && state.selectionNotice.carId === car.id
      ? noticeText(car, state.selectionNotice.change)
      : null;
  const active = activePreset(car, state.selectedOptionIds, presets);
  const sections = optionSectionRows(car);
  const noOptions = !car.options || car.options.length === 0;
  // Paint/rims sit beside the preview on lg; packages and extras go below in
  // two columns. Beside-the-image packages would leave a tall gap under it.
  const beside = sections.find((s) => s.id === "appearance");
  const below = sections.filter((s) => s !== beside);

  const renderRows = (section: SectionWithRows) =>
    section.rows.map((row) =>
      row.type === "option" ? (
        <OptionRowView key={row.key} option={row.option} view={view} />
      ) : (
        <GroupRowView key={row.key} row={row} view={view} />
      ),
    );

  const presetButtons = (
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
  );

  return (
    <Panel step={2} title="Configure Options" actions={presetButtons}>
      <Notice
        message={notice}
        onDismiss={() => dispatch({ type: "dismissNotice" })}
        className={notice ? "mb-3" : undefined}
      />
      {hasEstimatedPrices(car) && (
        <p className="mb-3 text-xs text-gray-500 flex items-center gap-1.5">
          <Badge tone="gray" size="xs" uppercase>
            Est.
          </Badge>
          = BMW.de hinnakirjast arvestatud (19% → 24% km), täpsusta edasimüüjaga
        </p>
      )}
      <div
        className={cn(
          "grid grid-cols-1 gap-4 items-start",
          beside && "lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)]",
        )}
      >
        <div className={cn(!beside && "lg:w-1/2")}>
          <Preview car={car} active={active} />
        </div>
        {beside && (
          <SectionView section={beside} columns={1}>
            {renderRows(beside)}
          </SectionView>
        )}
      </div>

      {below.length > 0 && (
        <div className="mt-4 space-y-4">
          {below.map((section) => (
            <SectionView key={section.id} section={section} columns={2}>
              {renderRows(section)}
            </SectionView>
          ))}
        </div>
      )}

      {noOptions && (
        <div className="mt-4 text-gray-500 italic p-4 bg-gray-50 rounded-lg text-center">
          No additional options available for this model.
        </div>
      )}
    </Panel>
  );
}
