export function Footer() {
  return (
    <footer className="mt-16 border-t border-border px-5 py-8">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-foreground">Built by Aakash</p>
          <p className="mt-1 max-w-xs">Questions, feedback or suggestions? Feel free to reach out.</p>
        </div>
        <nav aria-label="Contact" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <a
            className="rounded-md transition-colors hover:text-primary"
            href="https://www.linkedin.com/in/aakash7710/"
            target="_blank"
            rel="noreferrer noopener"
          >
            LinkedIn
          </a>
          <a className="rounded-md transition-colors hover:text-primary" href="mailto:akashak4258@gmail.com">
            Email
          </a>
          <a className="rounded-md transition-colors hover:text-primary" href="tel:+917710386569">
            Contact
          </a>
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-4xl text-xs text-muted-foreground">© 2026 DropCode</p>
    </footer>
  );
}
