import { useApp } from "@/context/AppContext";
import { Panel } from "@/components/ui/Panel";
import { CopyField } from "@/components/CopyField";
import { Grip } from "lucide-react";

const DEFAULT_BAR_LIVE_URL =
  "https://tikoverlay.live/widgets/bar-live/index.html?v=5.1&uid=98e48f69-2ffa-4e32-956d-22d959fccfa1";

/** Only the TikOverlay Bar Live link + copy button, in this app's own card scale. */
export function BarLiveCard() {
  const { t, settings } = useApp();
  const url = settings.barLiveUrl?.trim() || DEFAULT_BAR_LIVE_URL;

  return (
    <Panel title={t.barLive.title} icon={<Grip size={16} />} gold className="mb-6">
      <CopyField value={url} />
    </Panel>
  );
}
