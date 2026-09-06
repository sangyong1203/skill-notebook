import { ConfirmDialog } from "../../../components/ConfirmDialog";
import type { Skill } from "../types";

interface SkillDeleteDialogsProps {
  deletingSkill: Skill | null;
  onCloseDeletingSkill: () => void;
  onConfirmDeleteSkill: () => void;
  bulkDeleteOpen: boolean;
  onOpenChangeBulkDelete: (open: boolean) => void;
  selectedCount: number;
  onConfirmBulkDelete: () => void;
  isDeleting: boolean;
}

export function SkillDeleteDialogs({
  deletingSkill,
  onCloseDeletingSkill,
  onConfirmDeleteSkill,
  bulkDeleteOpen,
  onOpenChangeBulkDelete,
  selectedCount,
  onConfirmBulkDelete,
  isDeleting,
}: SkillDeleteDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={Boolean(deletingSkill)}
        onOpenChange={(open) => {
          if (!open) {
            onCloseDeletingSkill();
          }
        }}
        title="Skill을 삭제할까요?"
        description={`“${deletingSkill?.title ?? ""}”을 삭제하면 복구할 수 없습니다.`}
        onConfirm={onConfirmDeleteSkill}
        isPending={isDeleting}
      />
      <ConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={onOpenChangeBulkDelete}
        title={`${selectedCount}개의 Skill을 삭제할까요?`}
        description="선택한 Skill은 삭제 후 복구할 수 없습니다. 저장된 프로세스 내용에는 영향을 주지 않습니다."
        onConfirm={onConfirmBulkDelete}
        isPending={isDeleting}
      />
    </>
  );
}

