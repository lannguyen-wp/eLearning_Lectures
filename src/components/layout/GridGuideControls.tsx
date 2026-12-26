import { useState } from "react";

export interface GridGuideSettings {
  columns: number;
  rows: number;
}

interface GridGuideControlsProps {
  onGuideChange: (settings: GridGuideSettings | null) => void;
  onItemBordersChange: (visible: boolean) => void;
}

export function GridGuideControls({
  onGuideChange,
  onItemBordersChange,
}: GridGuideControlsProps) {
  const [columns, setColumns] = useState("24");
  const [rows, setRows] = useState("50");
  const [isVisible, setIsVisible] = useState(true);
  const [itemBordersVisible, setItemBordersVisible] = useState(true);
  const [hasTriedDisplay, setHasTriedDisplay] = useState(false);

  const columnCount = parseGridCount(columns);
  const rowCount = parseGridCount(rows);
  const hasValidDimensions = columnCount !== null && rowCount !== null;

  function updateGuide(nextColumns: string, nextRows: string) {
    if (!isVisible) return;

    const nextColumnCount = parseGridCount(nextColumns);
    const nextRowCount = parseGridCount(nextRows);
    onGuideChange(
      nextColumnCount !== null && nextRowCount !== null
        ? { columns: nextColumnCount, rows: nextRowCount }
        : null
    );
  }

  function toggleGuide() {
    if (isVisible) {
      setIsVisible(false);
      onGuideChange(null);
      return;
    }

    setHasTriedDisplay(true);
    if (columnCount === null || rowCount === null) return;

    setIsVisible(true);
    onGuideChange({ columns: columnCount, rows: rowCount });
  }

  function toggleItemBorders() {
    const nextVisible = !itemBordersVisible;
    setItemBordersVisible(nextVisible);
    onItemBordersChange(nextVisible);
  }

  return (
    <section
      aria-label="Slide grid guide"
      className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-slate-800">Grid guide</h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="text-xs font-medium text-slate-700">
          Columns
          <input
            type="number"
            min={1}
            max={100}
            step={1}
            value={columns}
            aria-invalid={hasTriedDisplay && columnCount === null}
            onChange={(event) => {
              const nextColumns = event.currentTarget.value;
              setColumns(nextColumns);
              updateGuide(nextColumns, rows);
            }}
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </label>
        <label className="text-xs font-medium text-slate-700">
          Rows
          <input
            type="number"
            min={1}
            max={100}
            step={1}
            value={rows}
            aria-invalid={hasTriedDisplay && rowCount === null}
            onChange={(event) => {
              const nextRows = event.currentTarget.value;
              setRows(nextRows);
              updateGuide(columns, nextRows);
            }}
            className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </label>
      </div>
      <button
        type="button"
        aria-pressed={isVisible}
        onClick={toggleGuide}
        className="mt-3 w-full rounded-lg bg-[#003A5F] px-3 py-2 text-sm font-semibold text-white hover:bg-[#05263b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        {isVisible ? "Hide grid" : "Display grid"}
      </button>
      <button
        type="button"
        aria-pressed={itemBordersVisible}
        onClick={toggleItemBorders}
        className="mt-2 w-full rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        {itemBordersVisible ? "Hide item borders" : "Show item borders"}
      </button>
      {hasTriedDisplay && !hasValidDimensions ? (
        <p role="alert" className="mt-2 text-xs text-red-700">
          Enter whole numbers from 1 to 100.
        </p>
      ) : null}
    </section>
  );
}

function parseGridCount(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 1 && count <= 100
    ? count
    : null;
}
