import type { Workflow, Status, StatusCategory } from '@/types';

export class WorkflowStateMachine {
  private statusMap: Map<string, Status>;
  private transitionMap: Map<string, Set<string>>;

  constructor(workflow: Workflow) {
    this.statusMap = new Map(workflow.statuses.map((s) => [s.id, s]));
    this.transitionMap = new Map();

    for (const t of workflow.transitions) {
      if (!this.transitionMap.has(t.fromId)) {
        this.transitionMap.set(t.fromId, new Set());
      }
      this.transitionMap.get(t.fromId)!.add(t.toId);
    }
  }

  canTransition(fromStatusId: string, toStatusId: string): boolean {
    if (fromStatusId === toStatusId) return false;
    return this.transitionMap.get(fromStatusId)?.has(toStatusId) ?? false;
  }

  getAllowedTransitions(fromStatusId: string): Status[] {
    const toIds = this.transitionMap.get(fromStatusId) ?? new Set<string>();
    return Array.from(toIds)
      .map((id) => this.statusMap.get(id))
      .filter((s): s is Status => s !== undefined)
      .sort((a, b) => a.order - b.order);
  }

  getStatus(statusId: string): Status | undefined {
    return this.statusMap.get(statusId);
  }

  getStatusesByCategory(category: StatusCategory): Status[] {
    return Array.from(this.statusMap.values())
      .filter((s) => s.category === category)
      .sort((a, b) => a.order - b.order);
  }

  getAllStatuses(): Status[] {
    return Array.from(this.statusMap.values()).sort((a, b) => a.order - b.order);
  }

  isTerminal(statusId: string): boolean {
    const status = this.statusMap.get(statusId);
    return status?.category === 'completed' || status?.category === 'cancelled';
  }
}
