import { Checkbox } from "../../../components/ui/Checkbox.js";
import { HtmlBody } from "../../mail/components/HtmlBody.js";

interface QuoteBlockProps {
  quote: string;
  isIncluded: boolean;
  onToggle: (quote: string | null) => void;
}

export function QuoteBlock({ quote, isIncluded, onToggle }: QuoteBlockProps) {
  return (
    <div className="space-y-3 border-t border-border pt-4 text-text-muted">
      <Checkbox
        label="Include the original message"
        checked={isIncluded}
        onChange={(event) => {
          if (event.target.checked) {
            onToggle(quote);
            return;
          }
          onToggle(null);
        }}
      />
      {isIncluded && <HtmlBody html={quote} />}
    </div>
  );
}
