import { MapPin } from "lucide-react";

export function InvitationPlace({ location }: { location: string }) {
  if (!location) {
    return null;
  }
  return (
    <p className="flex items-start gap-2">
      <MapPin className="mt-0.5 size-4 shrink-0 text-text-muted" />
      {/^https:\/\/\S+$/.test(location) && (
        <a
          href={location}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-soft hover:underline"
        >
          {location}
        </a>
      )}
      {!/^https:\/\/\S+$/.test(location) && <span>{location}</span>}
    </p>
  );
}
