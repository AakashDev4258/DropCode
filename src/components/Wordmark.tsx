import { Link } from "@tanstack/react-router";

export function Wordmark({ asLink = true }: { asLink?: boolean }) {
  const content = (
    <span className="font-display text-xl font-bold tracking-tight">
      <span className="text-foreground">DROP</span>
      <span className="text-primary">Code</span>
    </span>
  );
  if (!asLink) return content;
  return (
    <Link to="/" className="rounded-md" aria-label="DropCode home">
      {content}
    </Link>
  );
}
