import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_META } from "@/lib/utils";
import type { ProjectStatus } from "@/types/database";

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status] ?? {
    label: status,
    shortCode: "UNK",
    tone: "neutral" as const,
  };

  return (
    <Badge variant={meta.tone} className="font-medium">
      <span className="font-mono-tabular text-[10px] opacity-75">
        {meta.shortCode}
      </span>
      <span>{meta.label}</span>
    </Badge>
  );
}
