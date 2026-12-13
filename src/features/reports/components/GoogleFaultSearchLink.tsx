import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { googleFaultSearchUrl, type SearchVehicle } from "../lib/google-fault-search";

export function GoogleFaultSearchLink({ vehicle, codes, part }: { vehicle: SearchVehicle; codes: string[]; part?: { name: string; partNumber?: string | null } }) {
  return <Button asChild variant="outline" size="sm" className="h-auto max-w-full whitespace-normal text-start text-xs print:hidden">
    <a href={googleFaultSearchUrl(vehicle, codes, part)} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={part ? `بحث جوجل عن ${part.name} للكود ${codes.join("، ")}` : `بحث جوجل عن الكود ${codes.join("، ")}`}>
      <Search className="size-3 shrink-0" />{part ? part.name : <>بحث جوجل <span dir="ltr" className="font-mono">{codes.join("، ")}</span></>}
    </a>
  </Button>;
}