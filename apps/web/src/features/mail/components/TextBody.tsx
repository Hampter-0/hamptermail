import { Fragment } from "react";

const LINK = /(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/;

export function TextBody({ text }: { text: string }) {
  // split() keeps what the group matched, so every odd piece is a link.
  const pieces = text.split(LINK);
  return (
    <div className="text-sm/6 wrap-anywhere whitespace-pre-wrap">
      {pieces.map((piece, index) => {
        if (index % 2 === 0) {
          return <Fragment key={index}>{piece}</Fragment>;
        }
        return (
          <a
            key={index}
            href={piece}
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent-soft hover:text-accent-pale"
          >
            {piece}
          </a>
        );
      })}
    </div>
  );
}
