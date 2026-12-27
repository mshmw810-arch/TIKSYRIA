import { RedPhantomGoal } from "./RedPhantomGoal";
import { KurdGoalWidget } from "./KurdGoalWidget";
import type { Lang, LikeGoalDesign } from "@/types";

export interface LikeGoalWidgetProps {
  design: LikeGoalDesign;
  /** Real likes count for this session. */
  value: number;
  /** Goal target (always > 0). */
  target: number;
  /** Localised goal title. */
  label: string;
  lang: Lang;
  /** Action text shown under the bar (RED PHANTOM designs). */
  action?: string;
  /** Preview animation 0..1 (dashboard "play preview" button). */
  demo?: number;
}

/** Picks the widget for the selected design. */
export function LikeGoalWidget({ design, ...rest }: LikeGoalWidgetProps) {
  if (design === "kheart" || design === "star" || design === "sun") {
    return <KurdGoalWidget design={design} {...rest} />;
  }
  return <RedPhantomGoal design={design} {...rest} />;
}
