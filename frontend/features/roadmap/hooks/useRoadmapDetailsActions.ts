import { useCallback, useTransition } from 'react';
import { toast } from 'sonner';

import { StepStatus, UpdateStepPositionsPayload, UpdateStepRequestDto } from '../dal/api';
import {
  deleteRoadmapPhaseCommand,
  deleteRoadmapStepCommand,
  swapStepOrderCommand,
  updateRoadmapNotesCommand,
  updateRoadmapPhaseNameCommand,
  updateRoadmapStepCommand,
  updateRoadmapStepPositionsCommand,
  updateRoadmapStepStatusCommand,
} from '../dal/commands';
import type { RoadmapNoteChanges } from '../dal/schemas';

export function useRoadmapDetailsActions(roadmapId: string) {
  const [isPending, startTransition] = useTransition();

  const handleUpdateNotes = useCallback(
    async (changes: RoadmapNoteChanges) => {
      const [error] = await updateRoadmapNotesCommand(roadmapId, changes);
      return !error;
    },
    [roadmapId]
  );

  const handleDeleteStep = (stepId: string) => {
    startTransition(async () => {
      const [error] = await deleteRoadmapStepCommand(roadmapId, stepId);
      if (error) {
        toast.error('Nie udało się usunąć kroku');
      } else {
        toast.success('Krok został usunięty');
      }
    });
  };

  const handleSwapStepOrder = async (earlierStepId: string, laterStepId: string) => {
    const [error] = await swapStepOrderCommand({ roadmapId, earlierStepId, laterStepId });
    if (error?.type === 'InvalidOperation' || error?.type === 'NotFound')
      return 'conflict' as const;
    return error ? ('error' as const) : ('saved' as const);
  };

  const handleUpdatePositions = (payload: UpdateStepPositionsPayload) => {
    startTransition(async () => {
      const [error] = await updateRoadmapStepPositionsCommand(roadmapId, payload);
      if (error) {
        toast.error('Nie udało się zapisać pozycji');
      }
    });
  };

  const handleUpdateStatus = async (stepId: string, status: StepStatus) => {
    const [error] = await updateRoadmapStepStatusCommand(roadmapId, stepId, status);
    if (error) {
      throw error;
    }
  };

  const handleUpdatePhaseName = (phaseId: string, newName: string) => {
    startTransition(async () => {
      const [error] = await updateRoadmapPhaseNameCommand(roadmapId, phaseId, newName);
      if (error) {
        toast.error('Nie udało się zapisać nazwy fazy');
      } else {
        toast.success('Nazwa fazy została zaktualizowana');
      }
    });
  };

  const handleDeletePhase = (phaseId: string) => {
    startTransition(async () => {
      const [error] = await deleteRoadmapPhaseCommand(roadmapId, phaseId);
      if (error) {
        toast.error('Nie udało się usunąć fazy');
      } else {
        toast.success('Faza została usunięta');
      }
    });
  };

  const handleUpdateStep = (stepId: string, payload: UpdateStepRequestDto) => {
    startTransition(async () => {
      const [error] = await updateRoadmapStepCommand(roadmapId, stepId, payload);
      if (error) {
        toast.error('Nie udało się zaktualizować kroku');
      } else {
        toast.success('Krok został zaktualizowany');
      }
    });
  };

  return {
    handleUpdateNotes,
    handleUpdatePositions,
    handleSwapStepOrder,
    handleUpdateStatus,
    handleDeleteStep,
    handleUpdatePhaseName,
    handleDeletePhase,
    handleUpdateStep,
    isPending,
  };
}
