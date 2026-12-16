import { permanentRedirect } from "next/navigation";

// Links in previously delivered receipts still work on the web.
export default function LegacyApplicationPage() {
  permanentRedirect("/industry/application");
}
