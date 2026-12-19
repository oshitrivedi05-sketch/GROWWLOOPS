/** Signed-in area. Each section adds its own chrome; every page checks the session on the server. */
export default function ProductLayout({ children }: LayoutProps<"/">) {
  return <div className="flex min-h-screen flex-1 flex-col bg-surface-muted/40">{children}</div>;
}
