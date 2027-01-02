import ui from "@/components/ui/ui.module.css";

/** Shown in place of a page while it is fetched. The menu stays usable. */
export default function Loading() {
  return (
    <p className={ui.intro} role="status">
      Loading…
    </p>
  );
}
