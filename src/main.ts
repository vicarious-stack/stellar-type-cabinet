import { exercise, InputError, lookup, reference } from './lookup.ts';
import type { Mode, Query } from './lookup.ts';

const form = document.querySelector<HTMLFormElement>('#lookup');
const inputs = document.querySelector<HTMLFieldSetElement>('#inputs');
const source = document.querySelector<HTMLSelectElement>('#source');
const note = document.querySelector<HTMLParagraphElement>('#source-note');
const label = document.querySelector<HTMLInputElement>('#label');
const contract = document.querySelector<HTMLInputElement>('#contract');
const durability = document.querySelector<HTMLSelectElement>('#durability');
const status = document.querySelector<HTMLParagraphElement>('#status');
const rows = {
  string: document.querySelector<HTMLTableCellElement>('#string'),
  symbol: document.querySelector<HTMLTableCellElement>('#symbol'),
  bytes: document.querySelector<HTMLTableCellElement>('#bytes'),
};
if (!form || !inputs || !source || !note || !label || !contract || !durability || !status) {
  throw new Error('Lookup controls are missing');
}

function clearRows() {
  for (const cell of Object.values(rows)) {
    if (cell) {
      cell.textContent = '—';
      cell.classList.remove('found');
    }
  }
}

function setSource(query: Query, disclosure: string, fields: {
  label: HTMLInputElement;
  contract: HTMLInputElement;
  durability: HTMLSelectElement;
  note: HTMLElement;
  status: HTMLElement;
}) {
  fields.label.value = query.label;
  fields.contract.value = query.contract;
  fields.durability.value = query.durability;
  fields.note.textContent = disclosure;
  fields.status.textContent = 'Ready to look up the label.';
  clearRows();
}

const exerciseNote = 'Synthetic workshop data. The exercise works offline.';
const testnetNote = 'Read-only public Testnet. ResList uses a third-party reference contract, independently observed in Stellar Lab.';
const fields = { label, contract, durability, note, status };
source.addEventListener('change', () => {
  if (source.value === 'testnet') setSource(reference, testnetNote, fields);
  else setSource(exercise, exerciseNote, fields);
});
setSource(exercise, exerciseNote, fields);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (inputs.disabled) return;
  const query: Query = {
    label: label.value,
    contract: contract.value.trim(),
    durability: durability.value === 'temporary' ? 'temporary' : 'persistent',
  };
  const mode: Mode = source.value === 'testnet' ? 'testnet' : 'exercise';
  const submitter = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
  clearRows();
  status.textContent = 'Looking up all three key types.';
  inputs.disabled = true;
  try {
    const result = await lookup(query, mode);
    const prefix = result.ledger === null ? 'Library exercise' : 'Public Testnet, ledger ' + result.ledger;
    const matches = result.rows.filter((row) => row.present).length;
    status.textContent = prefix + '. ' + (matches === 0 ? 'No exact key matched.'
      : matches === 1 ? 'One exact key matched.' : matches + ' exact keys matched.');
    for (const row of result.rows) {
      const cell = rows[row.type];
      if (cell) {
        cell.textContent = row.present ? 'Found' : 'No match';
        cell.classList.toggle('found', row.present);
      }
    }
  } catch (error) {
    status.textContent = error instanceof InputError ? error.message
      : 'The Testnet lookup could not be completed. Try again.';
  } finally {
    const focusWasLost = document.activeElement === document.body;
    inputs.disabled = false;
    if (focusWasLost) submitter?.focus();
  }
});
