import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { WorkEntry, WorkOutcome, WorkType } from './App';

export type BulkChanges = Partial<Pick<WorkEntry, 'module' | 'workDone' | 'type' | 'reference'>>;

type Props = {
  modules: string[];
  outcomes: WorkOutcome[];
  workTypes: WorkType[];
  editableCount: number;
  lockedCount: number;
  onClose: () => void;
  onSave: (changes: BulkChanges) => void;
};

export function BulkEditDialog({ modules, outcomes, workTypes, editableCount, lockedCount, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [changes, setChanges] = useState<BulkChanges>({});

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function changeField<Field extends keyof BulkChanges>(field: Field, choice: string) {
    setChanges(previous => {
      const next = { ...previous };
      if (choice) next[field] = choice.slice(1) as BulkChanges[Field];
      else delete next[field];
      return next;
    });
  }

  const optionValue = (value: string | undefined) => value === undefined ? '' : `:${value}`;

  return (
    <dialog ref={dialog} className="modal work-entry-dialog" aria-labelledby="bulk-edit-title"
      onKeyDown={event => {
        if (event.key === 'Escape') event.stopPropagation();
      }}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-heading">
        <div>
          <h2 id="bulk-edit-title">Edit selected entries</h2>
          <p>
            {editableCount} editable {editableCount === 1 ? 'entry' : 'entries'}
            {lockedCount > 0 && ` · ${lockedCount} locked and skipped`}
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      </div>
      <form onSubmit={event => {
        event.preventDefault();
        if (editableCount && Object.keys(changes).length) onSave(changes);
      }}>
        <div className="form-grid">
          <label className="field">
            <span>Module / Area</span>
            <select value={optionValue(changes.module)}
              onChange={event => changeField('module', event.target.value)}>
              <option value="">Keep current</option>
              <option value={optionValue('')}>Clear module</option>
              {modules.map(name => <option key={name} value={optionValue(name)}>{name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Work Done / Outcome</span>
            <select value={optionValue(changes.workDone)}
              onChange={event => changeField('workDone', event.target.value)}>
              <option value="">Keep current</option>
              <option value={optionValue('')}>Clear outcome</option>
              {outcomes.map(outcome => <option key={outcome} value={optionValue(outcome)}>{outcome}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Type</span>
            <select value={optionValue(changes.type)}
              onChange={event => changeField('type', event.target.value)}>
              <option value="">Keep current</option>
              <option value={optionValue('')}>Clear type</option>
              {workTypes.map(type => <option key={type} value={optionValue(type)}>{type}</option>)}
            </select>
          </label>
          <div className="field">
            <label className="field">
              <span>Ticket / Reference</span>
              <select value={changes.reference === undefined ? '' : optionValue('')}
                onChange={event => changeField('reference', event.target.value)}>
                <option value="">Keep current</option>
                <option value={optionValue('')}>Set or clear ticket</option>
              </select>
            </label>
            {changes.reference !== undefined && (
              <input aria-label="New ticket / reference" placeholder="Leave blank to clear" value={changes.reference}
                onChange={event => setChanges(previous => ({ ...previous, reference: event.target.value }))} />
            )}
          </div>
        </div>
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-button" disabled={!editableCount || !Object.keys(changes).length}>
            Save changes
          </button>
        </div>
      </form>
    </dialog>
  );
}
