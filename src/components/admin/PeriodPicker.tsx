import { useState, useEffect } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { type DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type Period = { start: Date; end: Date };

const PRESETS = [
  { id: "h3", label: "Últimas 3 horas" },
  { id: "h6", label: "Últimas 6 horas" },
  { id: "h12", label: "Últimas 12 horas" },
  { id: "today", label: "Hoje" },
  { id: "yesterday", label: "Ontem" },
  { id: "yes-today", label: "De ontem para hoje" },
  { id: "d7", label: "Últimos 7 dias" },
  { id: "d30", label: "Últimos 30 dias" },
  { id: "custom", label: "Customizar intervalo" },
] as const;

type PresetId = (typeof PRESETS)[number]["id"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function fmtBR(d: Date) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function computePreset(id: PresetId): Period {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);
  end.setHours(23, 59, 0, 0);
  switch (id) {
    case "h3":
      start.setHours(now.getHours() - 3);
      return { start, end: new Date() };
    case "h6":
      start.setHours(now.getHours() - 6);
      return { start, end: new Date() };
    case "h12":
      start.setHours(now.getHours() - 12);
      return { start, end: new Date() };
    case "today":
      start.setHours(0, 0, 0, 0);
      return { start, end };
    case "yesterday": {
      const s = new Date(now);
      s.setDate(s.getDate() - 1);
      s.setHours(0, 0, 0, 0);
      const e = new Date(s);
      e.setHours(23, 59, 0, 0);
      return { start: s, end: e };
    }
    case "yes-today": {
      const s = new Date(now);
      s.setDate(s.getDate() - 1);
      s.setHours(0, 0, 0, 0);
      return { start: s, end };
    }
    case "d7":
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      return { start, end };
    case "d30":
      start.setDate(start.getDate() - 30);
      start.setHours(0, 0, 0, 0);
      return { start, end };
    default:
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      return { start, end };
  }
}

interface Props {
  value: Period;
  onChange: (p: Period) => void;
  className?: string;
}

export function PeriodPicker({ value, onChange, className }: Props) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<PresetId>("d7");
  const [draftRange, setDraftRange] = useState<DateRange | undefined>({
    from: value.start,
    to: value.end,
  });
  const [startHour, setStartHour] = useState(pad(value.start.getHours()));
  const [startMin, setStartMin] = useState(pad(value.start.getMinutes()));
  const [endHour, setEndHour] = useState(pad(value.end.getHours()));
  const [endMin, setEndMin] = useState(pad(value.end.getMinutes()));

  useEffect(() => {
    if (open) {
      setDraftRange({ from: value.start, to: value.end });
      setStartHour(pad(value.start.getHours()));
      setStartMin(pad(value.start.getMinutes()));
      setEndHour(pad(value.end.getHours()));
      setEndMin(pad(value.end.getMinutes()));
    }
  }, [open, value.start, value.end]);

  const applyPreset = (id: PresetId) => {
    setPreset(id);
    if (id === "custom") return;
    const p = computePreset(id);
    setDraftRange({ from: p.start, to: p.end });
    setStartHour(pad(p.start.getHours()));
    setStartMin(pad(p.start.getMinutes()));
    setEndHour(pad(p.end.getHours()));
    setEndMin(pad(p.end.getMinutes()));
  };

  const handleApply = () => {
    if (!draftRange?.from) return;
    const start = new Date(draftRange.from);
    start.setHours(Number(startHour) || 0, Number(startMin) || 0, 0, 0);
    const end = new Date(draftRange.to ?? draftRange.from);
    end.setHours(Number(endHour) || 23, Number(endMin) || 59, 0, 0);
    onChange({ start, end });
    setOpen(false);
  };

  const hourOptions = Array.from({ length: 24 }, (_, i) => pad(i));
  const minOptions = Array.from({ length: 60 }, (_, i) => pad(i));

  const draftFrom = draftRange?.from ?? value.start;
  const draftTo = draftRange?.to ?? draftRange?.from ?? value.end;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-left text-sm shadow-sm hover:bg-accent/30",
            className,
          )}
        >
          <CalendarIcon className="h-4 w-4 text-muted-foreground" />
          <span>
            {fmtBR(value.start)} → {fmtBR(value.end)}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="flex flex-col sm:flex-row">
          {/* Presets */}
          <ul className="border-b sm:border-b-0 sm:border-r min-w-[180px] py-2 text-sm">
            {PRESETS.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={cn(
                    "block w-full px-4 py-1.5 text-left hover:bg-accent",
                    preset === p.id && "bg-primary text-primary-foreground hover:bg-primary",
                  )}
                >
                  {p.label}
                </button>
              </li>
            ))}
          </ul>

          {/* Calendar + time */}
          <div className="p-2">
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={draftRange}
              onSelect={(r) => {
                setDraftRange(r);
                setPreset("custom");
              }}
              defaultMonth={draftFrom}
            />
            <div className="mt-2 flex items-center justify-between gap-4 px-2 pb-2 text-sm">
              <div className="flex items-center gap-1">
                <Select value={startHour} onValueChange={setStartHour}>
                  <SelectTrigger className="h-8 w-[64px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-60">
                    {hourOptions.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                  </SelectContent>
                </Select>
                <span>:</span>
                <Select value={startMin} onValueChange={setStartMin}>
                  <SelectTrigger className="h-8 w-[64px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-60">
                    {minOptions.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1">
                <Select value={endHour} onValueChange={setEndHour}>
                  <SelectTrigger className="h-8 w-[64px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-60">
                    {hourOptions.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                  </SelectContent>
                </Select>
                <span>:</span>
                <Select value={endMin} onValueChange={setEndMin}>
                  <SelectTrigger className="h-8 w-[64px]"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-60">
                    {minOptions.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t px-2 py-2">
              <div className="text-xs text-muted-foreground">
                {fmtBR(draftFrom)} → {fmtBR(draftTo)}
              </div>
              <div className="flex gap-2">
                <Button variant="destructive" size="sm" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button size="sm" onClick={handleApply}>
                  Aplicar
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}