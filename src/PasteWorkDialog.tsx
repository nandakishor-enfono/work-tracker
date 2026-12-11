import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { WorkType } from './App';
import { parseWorkDescription, type WorkEntryDraft, type WorkEntryMode } from './parseWorkDescription';

type Props = {
  dateLabel: string;
  modules: string[];
  workTypes: WorkType[];
  onClose: () => void;
  onSave: (drafts: WorkEntryDraft[], module: string) => boolean;
};

export function PasteWorkDialog({ dateLabel, modules, workTypes, onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const descriptionInput = useRef<HTMLTextAreaElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [description, setDescription] = useState('');
  const [drafts, setDrafts] = useState<WorkEntryDraft[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [module, setModule] = useState('');
  const [sharedReference, setSharedReference] = useState('');
  const [error, setError] = useState('');
  const selected = drafts.filter(draft => draft.included);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    if (reviewing) reviewHeading.current?.focus();
    else descriptionInput.current?.focus();
  }, [reviewing]);

  function reviewDescription() {
    if (!drafts.length) {
      const parsed = parseWorkDescription(description);
      if (!parsed.length) {
        setError('Enter at least one work item to review.');
        return;
      }
      setDrafts(parsed);
    }
    setReviewing(true);
  }

  function updateDraft(index: number, changes: Partial<WorkEntryDraft>) {
    setDrafts(current => current.map((draft, position) =>
      position === index ? { ...draft, ...changes } : draft
    ));
  }

  return (
    <dialog
      ref={dialog}
      className="modal work-entry-dialog"
      aria-labelledby="paste-work-title"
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
          <h2 id="paste-work-title" ref={reviewHeading} tabIndex={-1}>
            {reviewing ? 'Review work entries' : 'Paste work description'}
          </h2>
          <p>Work log for {dateLabel}</p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      </div>
      <form onKeyDown={event => {
        // Keep keyboard edits in review until the user activates the Save button.
        if (reviewing && event.key === 'Enter' && event.target instanceof HTMLInputElement &&
          (event.target.type === 'text' || event.target.type === 'number') && !event.nativeEvent.isComposing) {
          event.preventDefault();
        }
      }} onSubmit={event => {
        event.preventDefault();
        if (!reviewing) {
          reviewDescription();
        } else if (selected.length && onSave(selected.map(draft => ({
          ...draft,
          reference: draft.reference ?? sharedReference,
        })), module)) {
          onClose();
        }
      }}>
        {reviewing ? (
          <>
            <div className="form-grid">
              <label className="field">
                <span>Module / Area for selected entries</span>
                <select value={module} onChange={event => setModule(event.target.value)}>
                  <option value="">(None / Blank)</option>
                  {modules.map(name => <option key={name}>{name}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Default ticket / reference</span>
                <input value={sharedReference} onChange={event => setSharedReference(event.target.value)} />
              </label>
            </div>
            <ul className="paste-work-list">
              {drafts.map((draft, index) => (
                <li key={index}>
                  <label className="paste-work-selection">
                    <input
                      type="checkbox"
                      checked={draft.included}
                      onChange={event => updateDraft(index, { included: event.target.checked })}
                    />
                    <span>{draft.activity}</span>
                  </label>
                  <fieldset className="paste-work-fields" disabled={!draft.included} aria-label={draft.activity}>
                    <label className="field">
                      <span>Status</span>
                      <select value={draft.mode} onChange={event => updateDraft(index, { mode: event.target.value as WorkEntryMode })}>
                        <option value="completed">Completed</option>
                        <option value="in-progress">In progress</option>
                        <option value="tomorrow">Tomorrow’s plan</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Type</span>
                      <select value={draft.type} onChange={event => updateDraft(index, { type: event.target.value as WorkType })}>
                        <option value="">(None / Blank)</option>
                        {workTypes.map(type => <option key={type}>{type}</option>)}
                      </select>
                    </label>
                    <label className="field">
                      <span>Hours</span>
                      <input type="number" min="0" max="24" step="0.01" value={draft.hours}
                        onChange={event => updateDraft(index, { hours: event.target.value })} />
                    </label>
                    <label className="field">
                      <span>Ticket / Reference</span>
                      <input value={draft.reference ?? sharedReference}
                        onChange={event => updateDraft(index, { reference: event.target.value })} />
                    </label>
                  </fieldset>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <label className="field">
            <span>Work description</span>
            <textarea
              ref={descriptionInput}
              rows={10}
              required
              aria-describedby="paste-work-help"
              value={description}
              onChange={event => {
                setDescription(event.target.value);
                setDrafts([]);
                setError('');
              }}
            />
            <small id="paste-work-help">
              Use one item per line. Section headings such as *Voucher Posting* apply to the items below.
              Entries default to Completed. Start an item with “Skip:”, “In progress:” or “Tomorrow:” to change that.
              Add a ticket ID and a duration such as PS-1585 Fixed allocation rounding (45m).
            </small>
            {error && <small role="alert">{error}</small>}
          </label>
        )}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={reviewing ? () => setReviewing(false) : onClose}>
            {reviewing ? 'Back to description' : 'Cancel'}
          </button>
          <button type="submit" className="primary-button" disabled={reviewing && !selected.length}>
            {reviewing ? `Save ${selected.length} ${selected.length === 1 ? 'entry' : 'entries'}` : 'Review entries'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
