import { Target } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PageHeader } from "@/components/ui/PageHeader";
import LikeGoalSection from "./goals/LikeGoalSection";

/**
 * الأهداف والإجراءات — shows the RED PHANTOM likes goal.
 * The remaining goals (followers / gifts / shares) keep their settings and are
 * still rendered by the goals overlay; only the likes goal has a full section.
 */
export default function GoalsPage() {
  const { t } = useApp();
  return (
    <>
      <PageHeader title={t.goals.title} subtitle={t.goals.subtitle} icon={<Target size={24} />} />
      <LikeGoalSection />
    </>
  );
}
