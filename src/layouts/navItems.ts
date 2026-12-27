import { Activity, BarChart3, BellRing, Globe2, Home, Link2, MessagesSquare, Plug, ShoppingBag, Swords, Target, Trophy, type LucideIcon } from "lucide-react";
import type { PageId } from "@/types";

export const navItems: { id: PageId; icon: LucideIcon }[] = [
  { id: "home", icon: Home },
  { id: "store", icon: ShoppingBag },
  { id: "alerts", icon: BellRing },
  { id: "integrations", icon: Plug },
  { id: "events", icon: Activity },
  { id: "analytics", icon: BarChart3 },
  { id: "rankings", icon: Trophy },
  { id: "goals", icon: Target },
  { id: "challenges", icon: Swords },
  { id: "social", icon: Globe2 },
  { id: "comments", icon: MessagesSquare },
  { id: "links", icon: Link2 },
];
