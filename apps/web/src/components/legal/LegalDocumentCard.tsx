import type { LegalDocument } from "@/lib/api/types";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";

interface LegalDocumentCardProps {
  document: LegalDocument;
  checked: boolean;
  onToggle: (checked: boolean) => void;
}

export function LegalDocumentCard({
  document,
  checked,
  onToggle,
}: LegalDocumentCardProps) {
  return (
    <Card>
      <CardHeader>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onToggle(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-border-strong accent-accede"
          />
          <div>
            <h3 className="font-display text-lg">{document.title}</h3>
            <p className="font-mono text-xs text-content-tertiary">
              {document.slug} · v{document.version} · {document.locale}
            </p>
          </div>
        </label>
      </CardHeader>
      <CardBody>
        <div className="prose prose-invert max-w-none text-sm leading-relaxed text-content-secondary">
          <pre className="whitespace-pre-wrap font-sans">{document.contentMarkdown}</pre>
        </div>
      </CardBody>
    </Card>
  );
}
