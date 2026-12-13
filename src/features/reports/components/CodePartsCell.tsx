import { X } from "lucide-react";
import type { Part } from "@/features/parts/services/parts.service";
import type { ObdCodePartLink } from "@/features/parts/services/obd-code-parts.service";
import { errorMessage } from "@/lib/data-provider";
import { useLinkPartToCode, useUnlinkPart } from "../hooks/useObdCodePartLinks";
import { Button } from "@/components/ui/button";
import type { SearchVehicle } from "../lib/google-fault-search";
import { GoogleFaultSearchLink } from "./GoogleFaultSearchLink";

export function CodePartsCell({ code, links, parts, vehicle }: { code: string; links: ObdCodePartLink[]; parts: Part[]; vehicle: SearchVehicle }) {
  const link = useLinkPartToCode();
  const unlink = useUnlinkPart();
  const linked = links.flatMap(l => { const p = parts.find(p => p.id === l.part_id); return p ? [{ l, p }] : []; });
  const available = parts.filter(p => !links.some(l => l.part_id === p.id));
  const err = link.error ?? unlink.error;
  return <div className="min-w-40 space-y-1">
    {linked.map(({ l, p }) => <span key={l.id} className="me-1 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
      {p.name_ar}
      <Button type="button" variant="ghost" size="icon" className="size-5 print:hidden" disabled={unlink.isPending} aria-label={`إزالة ${p.name_ar} من ${code}`} onClick={() => unlink.mutate(l.id)}><X className="size-3" /></Button>
    </span>)}
    {linked.map(({ p }) => <GoogleFaultSearchLink key={`search-${p.id}`} vehicle={vehicle} codes={[code]} part={{ name: p.name_ar, partNumber: p.part_number }} />)}
    {parts.length === 0 ? <p className="text-xs text-ink-soft">لا توجد قطع لهذه السيارة</p> :
      available.length > 0 && <select aria-label={`ربط قطعة بالكود ${code}`} className="w-full rounded-md border border-input bg-background p-1 text-xs print:hidden" value="" disabled={link.isPending}
        onChange={e => e.target.value && link.mutate({ code, partId: e.target.value })}>
        <option value="">+ ربط قطعة</option>
        {available.map(p => <option key={p.id} value={p.id}>{p.name_ar}{p.part_number ? ` (${p.part_number})` : ""}</option>)}
      </select>}
    {err && <p role="alert" className="text-xs text-destructive">{errorMessage(err)}</p>}
  </div>;
}
