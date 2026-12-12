import { useState } from "react";
import {
  BedDouble,
  Bath,
  Utensils,
  Home,
  Sparkles,
  Layers,
  Boxes,
  Maximize2,
  Hammer,
  Wand2,
  Minus,
  Plus,
} from "lucide-react";
import { RoomId, ROOM_DEFINITIONS, autoDistributeRooms } from "@/lib/estimation/house-plan";

interface FloorRoomMatrixProps {
  floors: number;
  rooms: Record<RoomId, string>;
  distribution: Partial<Record<RoomId, number[]>> | undefined;
  onChangeDistribution: (dist: Record<RoomId, number[]>) => void;
  onUpdateTotalRoom: (room: RoomId, total: string) => void;
}

const ROOM_ICONS: Record<RoomId, typeof BedDouble> = {
  bedrooms: BedDouble,
  bathrooms: Bath,
  kitchens: Utensils,
  livingRooms: Home,
  diningRooms: Utensils,
  poojaRooms: Sparkles,
  studyRooms: Layers,
  storeRooms: Boxes,
  balconies: Maximize2,
  utilityRooms: Hammer,
  guestRooms: BedDouble,
};

export function FloorRoomMatrix({
  floors,
  rooms,
  distribution,
  onChangeDistribution,
  onUpdateTotalRoom,
}: FloorRoomMatrixProps) {
  const [activeFloor, setActiveFloor] = useState<number>(0);

  if (floors <= 1) return null;

  // Initialize or repair distribution if necessary
  const currentDist: Record<RoomId, number[]> = {} as Record<RoomId, number[]>;
  for (const def of ROOM_DEFINITIONS) {
    const total = parseInt(rooms[def.id] || "0", 10) || 0;
    const existing = distribution?.[def.id];
    if (existing && existing.length === floors && existing.reduce((a, b) => a + b, 0) === total) {
      currentDist[def.id] = [...existing];
    } else {
      currentDist[def.id] = autoDistributeRooms(def.id, total, floors);
    }
  }

  const handleAutoBalance = () => {
    const next: Record<RoomId, number[]> = {} as Record<RoomId, number[]>;
    for (const def of ROOM_DEFINITIONS) {
      const total = parseInt(rooms[def.id] || "0", 10) || 0;
      next[def.id] = autoDistributeRooms(def.id, total, floors);
    }
    onChangeDistribution(next);
  };

  const adjustFloorCount = (roomId: RoomId, floorIdx: number, delta: number) => {
    const arr = [...(currentDist[roomId] || new Array(floors).fill(0))];
    const curr = arr[floorIdx] ?? 0;
    const nextVal = Math.max(0, curr + delta);
    arr[floorIdx] = nextVal;

    const nextDist = { ...currentDist, [roomId]: arr };
    const newTotal = arr.reduce((a, b) => a + b, 0);

    onChangeDistribution(nextDist);
    onUpdateTotalRoom(roomId, String(newTotal));
  };

  const floorNames = Array.from({ length: floors }, (_, i) =>
    i === 0 ? "Ground Floor" : i === 1 ? "1st Floor" : i === 2 ? "2nd Floor" : `${i}th Floor`,
  );

  return (
    <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/15 pb-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
            Multi-Floor Spatial Architecture
          </span>
          <h3 className="text-base font-bold text-foreground">
            Floor-by-Floor Room Distribution ({floors} Floors)
          </h3>
          <p className="text-xs text-muted-foreground">
            Fine-tune room allocations per level or auto-balance based on architectural design
            standards.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAutoBalance}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-colors"
        >
          <Wand2 className="size-3.5" />
          <span>Auto-Balance Across Floors</span>
        </button>
      </div>

      {/* Floor Selector Tabs */}
      <div className="mt-4 flex flex-wrap gap-2">
        {floorNames.map((name, idx) => {
          const roomCountOnFloor = ROOM_DEFINITIONS.reduce(
            (sum, def) => sum + (currentDist[def.id]?.[idx] ?? 0),
            0,
          );
          const isSelected = activeFloor === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveFloor(idx)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-background border border-border text-foreground hover:bg-secondary/70"
              }`}
            >
              <span>{name}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  isSelected
                    ? "bg-primary-foreground/20 text-primary-foreground"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                {roomCountOnFloor} rooms
              </span>
            </button>
          );
        })}
      </div>

      {/* Rooms on Active Floor */}
      <div className="mt-4 rounded-xl border border-border/80 bg-background p-4 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <span className="text-xs font-bold text-foreground">
            Rooms Assigned to {floorNames[activeFloor]}
          </span>
          <span className="text-[11px] text-muted-foreground">
            Use (+ / -) to allocate or add rooms on this floor
          </span>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {ROOM_DEFINITIONS.map((def) => {
            const countOnThisFloor = currentDist[def.id]?.[activeFloor] ?? 0;
            const totalCount = parseInt(rooms[def.id] || "0", 10) || 0;
            const Icon = ROOM_ICONS[def.id] || Home;

            return (
              <div
                key={def.id}
                className="flex items-center justify-between rounded-lg border border-border/70 bg-secondary/20 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <div className="flex size-6 items-center justify-center rounded bg-primary/10 text-primary">
                    <Icon className="size-3.5" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-foreground">{def.label}</span>
                    <span className="ml-1.5 text-[10px] text-muted-foreground">
                      (Total in House: {totalCount})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustFloorCount(def.id, activeFloor, -1)}
                    disabled={countOnThisFloor <= 0}
                    className="flex size-6 items-center justify-center rounded border border-border bg-background hover:bg-secondary disabled:opacity-30"
                  >
                    <Minus className="size-2.5" />
                  </button>
                  <span className="w-7 text-center text-xs font-bold tabular-nums">
                    {countOnThisFloor}
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustFloorCount(def.id, activeFloor, 1)}
                    className="flex size-6 items-center justify-center rounded border border-border bg-background hover:bg-secondary"
                  >
                    <Plus className="size-2.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
