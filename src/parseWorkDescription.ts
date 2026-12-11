import { extractTaskAndReference } from './extractTaskAndReference';
import type { WorkType } from './App';

export type WorkEntryMode = 'completed' | 'in-progress' | 'tomorrow';

export type WorkEntryDraft = {
  activity: string;
  mode: WorkEntryMode;
  included: boolean;
  reference?: string;
  hours: string;
  type: WorkType;
};

export function parseWorkDescription(description: string): WorkEntryDraft[] {
  const drafts: WorkEntryDraft[] = [];
  let section = '';

  for (const rawLine of description.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const heading = line.match(/^(?:#{1,6}\s+(.+)|\*\*(.+?)\*\*|\*([^*]+)\*)$/);
    if (heading) {
      section = (heading[1] || heading[2] || heading[3]).trim();
      continue;
    }

    let activity = line.replace(/^(?:[•*+-]|\d+[.)])\s+/, '');
    const checkbox = activity.match(/^\[([ x])\]\s+/i);
    if (checkbox) activity = activity.slice(checkbox[0].length);

    const instruction = activity.match(/^(skip|tomorrow|in progress|completed):\s*/i);
    if (instruction) activity = activity.slice(instruction[0].length);
    if (!activity) continue;

    let hours = '';
    const duration = activity.match(/\s+\((?:(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*m)?|(\d+)\s*m)\)\s*$/i);
    if (duration) {
      const time = Number(duration[1] || 0) + Number(duration[2] || duration[3] || 0) / 60;
      if (time <= 24) {
        hours = String(Math.round(time * 100) / 100);
        activity = activity.slice(0, duration.index).trimEnd();
      }
    }
    let { reference } = extractTaskAndReference(activity);
    if (reference) {
      const start = activity.indexOf(reference);
      const before = activity.slice(0, start);
      const after = activity.slice(start + reference.length);
      if (/\w-$/.test(before) || /^-\w/.test(after)) {
        reference = '';
      } else if (start === 0 && /^[\s:–—]|^-(?=\s)/.test(after)) {
        // Remove an explicit ticket prefix and preserve references inside the activity.
        activity = after.trimStart().replace(/^(?:[:–—]|-(?=\s))\s*/, '') || activity;
      }
    }

    const status = instruction?.[1].toLowerCase();
    drafts.push({
      activity: section ? `${section} — ${activity}` : activity,
      mode: status === 'tomorrow' ? 'tomorrow' : status === 'in progress' ? 'in-progress' : 'completed',
      included: status !== 'skip' && checkbox?.[1] !== ' ',
      reference: reference || undefined,
      hours,
      type: '',
    });
  }

  return drafts;
}
