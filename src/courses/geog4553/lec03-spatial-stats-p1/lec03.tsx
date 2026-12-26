import { useState } from "react";
import "./lec03.css";

export function ContiguityGrid() {
  const gridSize = 5;
  const [rule, setRule] = useState<"rook" | "queen">("rook");
  const [selectedCell, setSelectedCell] = useState(13);
  const selectedRow = Math.floor((selectedCell - 1) / gridSize);
  const selectedColumn = (selectedCell - 1) % gridSize;

  function isNeighbor(cell: number): boolean {
    if (cell === selectedCell) return false;

    const rowDistance = Math.abs(Math.floor((cell - 1) / gridSize) - selectedRow);
    const columnDistance = Math.abs(((cell - 1) % gridSize) - selectedColumn);
    return rule === "rook"
      ? rowDistance + columnDistance === 1
      : Math.max(rowDistance, columnDistance) === 1;
  }

  return (
    <>
      <p className="slide-activity-instruction">
        Click a cell to see its neighbors under each contiguity rule.
      </p>
      <div className="contiguity-grid-area">
        <div className="contiguity-cell-grid" role="group" aria-label="Select a cell">
          {Array.from({ length: gridSize * gridSize }, (_, index) => {
            const cell = index + 1;
            const isSelected = cell === selectedCell;
            const neighbor = isNeighbor(cell);
            const cellColor = isSelected
              ? "border-[#003A5F] bg-[#003A5F] text-white"
              : neighbor
                ? "border-blue-300 bg-blue-50 text-[#003A5F]"
                : "border-slate-200 bg-slate-50 text-slate-500";

            return (
              <button
                key={cell}
                type="button"
                aria-label={`Cell ${cell}${isSelected ? ", selected" : neighbor ? ", neighbor" : ""}`}
                aria-pressed={isSelected}
                onClick={() => setSelectedCell(cell)}
                className={`contiguity-cell rounded-md border font-normal transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700 ${cellColor}`}
              >
                {cell}
              </button>
            );
          })}
        </div>
      </div>
      <div className="slide-option-toolbar contiguity-rule-toolbar" role="group" aria-label="Contiguity rule">
        <button
          type="button"
          aria-pressed={rule === "rook"}
          onClick={() => setRule("rook")}
        >
          Rook
        </button>
        <button
          type="button"
          aria-pressed={rule === "queen"}
          onClick={() => setRule("queen")}
        >
          Queen
        </button>
      </div>
    </>
  );
}
