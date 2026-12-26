import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileUp, Loader2, Square, Upload, XCircle } from 'lucide-react';
import { api, type EstablishmentInput } from '../lib/api';
import { csvRecords, downloadCsv } from '../lib/csv';
import { SNAPSHOT_KEY, type Directory } from '../lib/directory';
import {
  COLUMNS,
  missingColumns,
  validateDoctors,
  validateEstablishments,
  type DoctorImport,
  type ImportKind,
  type ImportRow
} from '../lib/importRows';
import { useMeta } from '../lib/meta';
import { plural } from '../lib/stats';
import { formatDays, formatRange } from '../lib/time';
import type { Meta } from '../lib/types';
import { cn } from '../lib/cn';
import { WithDirectory } from '../components/layout/WithDirectory';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { inputClass } from '../components/ui/Field';
import { Card, CardHeader, EmptyState, PageHeader, Segmented } from '../components/ui/Layout';
import { useToast } from '../components/ui/Toast';

type Row = ImportRow<EstablishmentInput> | ImportRow<DoctorImport>;

type Result = { ok: true; id: string } | { ok: false; message: string };

const NOTES: Record<ImportKind, Record<string, string>> = {
  establishments: {
    name: 'Required',
    type: 'One of the listed types; Doctor Chamber if empty',
    district: 'Required',
    subDistrict: 'Town or block',
    address: 'Required',
    pinCode: 'Required, 6 digits',
    phone: 'Shown to patients',
    latitude: 'Required, decimal degrees',
    longitude: 'Required, decimal degrees'
  },
  doctors: {
    fullName: 'Required',
    specialty: 'Required, from the specialty list',
    registrationNumber: 'Used to spot duplicates',
    qualifications: 'e.g. MBBS, MD',
    experienceYears: 'Whole years, 0–65',
    primaryPhone: 'Private, never shown to patients',
    languages: 'Separate with ;',
    establishment: 'Establishment ID or exact name',
    days: 'e.g. Mon;Wed;Fri or Mon-Sat',
    startTime: '24-hour HH:mm',
    endTime: '24-hour HH:mm, after start'
  }
};

const status = (row: Row, result: Result | undefined) => {
  if (result) return result.ok ? 'done' : 'failed';
  if (row.errors.length) return 'invalid';
  return row.duplicate ? 'duplicate' : 'ready';
};

const Details = ({ row, kind, directory }: { row: Row; kind: ImportKind; directory: Directory }) => {
  const get = (column: string) => row.cells[column.toLowerCase()] ?? '';
  if (kind === 'establishments') {
    return <span>{[get('type') || 'Doctor Chamber', get('subDistrict'), get('district'), get('pinCode')].filter(Boolean).join(' · ')}</span>;
  }
  const input = row.input as DoctorImport | null;
  const sitting = input?.sittings[0];
  const place = sitting ? directory.establishment(sitting.establishmentId)?.name : get('establishment');
  const sessions = sitting?.sessions ?? [];
  const timing = sessions.length ? `${formatDays(sessions.map(s => s.dayOfWeek))} ${formatRange(sessions[0].startTime, sessions[0].endTime)}` : '';
  return (
    <span>
      {[get('specialty'), place, timing]
        .filter(Boolean)
        .join(' · ')}
    </span>
  );
};

const RowStatus = ({ row, result }: { row: Row; result: Result | undefined }) => {
  const state = status(row, result);
  if (state === 'done') {
    return (
      <span className="inline-flex items-center gap-1.5 text-success-ink">
        <CheckCircle2 className="w-4 h-4" aria-hidden />
        Created
      </span>
    );
  }
  if (state === 'failed') {
    return (
      <span className="inline-flex items-start gap-1.5 text-danger">
        <XCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
        {result && !result.ok && result.message}
      </span>
    );
  }
  if (state === 'invalid') {
    return (
      <div>
        <Badge tone="red">Fix before import</Badge>
        <ul className="mt-1 space-y-0.5 text-xs text-danger-ink">
          {row.errors.map(e => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    );
  }
  if (state === 'duplicate') {
    return (
      <div>
        <Badge tone="amber">Possible duplicate</Badge>
        <p className="mt-1 text-xs text-warning-ink">{row.duplicate}</p>
      </div>
    );
  }
  return <Badge tone="green">Ready</Badge>;
};

const ImportPanel = ({ kind, directory, meta }: { kind: ImportKind; directory: Directory; meta: Meta }) => {
  const client = useQueryClient();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [problem, setProblem] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [results, setResults] = useState<Map<number, Result>>(new Map());
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const noun = kind === 'establishments' ? 'establishment' : 'doctor';
  const columns = COLUMNS[kind];

  useEffect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [running]);

  useEffect(
    () => () => {
      cancelRef.current = true;
    },
    []
  );

  const reset = () => {
    setRows(null);
    setProblem('');
    setResults(new Map());
    setSelected(new Set());
    setProgress(0);
  };

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setText(await file.text());
    setFileName(file.name);
    reset();
  };

  const preview = () => {
    reset();
    const { keys, records } = csvRecords(text);
    if (!keys.length) return setProblem('Paste CSV text or choose a .csv file first.');
    const missing = missingColumns(kind, keys);
    if (missing.length) return setProblem(`The header row is missing: ${missing.join(', ')}. Download the template to see the expected columns.`);
    if (!records.length) return setProblem('Only a header row was found. Add one row per ' + noun + '.');
    const checked: Row[] = kind === 'establishments' ? validateEstablishments(records, meta, directory) : validateDoctors(records, meta, directory);
    setRows(checked);
    setSelected(new Set(checked.filter(r => !r.errors.length && !r.duplicate).map(r => r.line)));
  };

  const toggle = (line: number) =>
    setSelected(current => {
      const next = new Set(current);
      if (next.has(line)) next.delete(line);
      else next.add(line);
      return next;
    });

  const queue = rows?.filter(r => selected.has(r.line) && r.input && !results.get(r.line)?.ok) ?? [];

  const run = async () => {
    cancelRef.current = false;
    setRunning(true);
    setProgress(0);
    setTotal(queue.length);
    let created = 0;
    let failed = 0;
    for (const row of queue) {
      if (cancelRef.current) break;
      try {
        const entity =
          kind === 'establishments' ? await api.createEstablishment(row.input as EstablishmentInput) : await api.createDoctor(row.input as DoctorImport);
        created++;
        setResults(current => new Map(current).set(row.line, { ok: true, id: entity.id }));
      } catch (error) {
        failed++;
        setResults(current => new Map(current).set(row.line, { ok: false, message: (error as Error).message }));
      }
      setProgress(p => p + 1);
    }
    setRunning(false);
    await client.invalidateQueries({ queryKey: SNAPSHOT_KEY });
    if (created) toast.success(`${plural(created, noun)} created${failed ? `, ${failed} failed` : ''}`);
    else if (failed) toast.error(`${plural(failed, noun)} could not be created`);
  };

  const counts = rows
    ? {
        ready: rows.filter(r => status(r, results.get(r.line)) === 'ready').length,
        duplicate: rows.filter(r => status(r, results.get(r.line)) === 'duplicate').length,
        invalid: rows.filter(r => status(r, results.get(r.line)) === 'invalid').length,
        done: rows.filter(r => status(r, results.get(r.line)) === 'done').length,
        failed: rows.filter(r => status(r, results.get(r.line)) === 'failed').length
      }
    : null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title={`1. Add your ${noun} rows`}
          description="Paste CSV text or choose a file. Nothing is saved until you press Import."
          actions={
            <Button variant="outline" size="sm" icon={<Download className="w-3.5 h-3.5" />} onClick={() => downloadCsv(`doctimings-${kind}-template.csv`, [columns])}>
              Template
            </Button>
          }
        />
        <div className="px-5 pb-5 space-y-4">
          <details className="rounded-lg border border-border bg-canvas px-4 py-3 text-sm">
            <summary className="cursor-pointer font-medium text-ink">Columns ({columns.length})</summary>
            <dl className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
              {columns.map(c => (
                <div key={c} className="flex gap-2">
                  <dt className="font-mono text-xs text-ink pt-0.5 shrink-0">{c}</dt>
                  <dd className="text-xs text-subtle pt-0.5">{NOTES[kind][c]}</dd>
                </div>
              ))}
            </dl>
            {kind === 'doctors' && (
              <p className="mt-3 text-xs text-subtle">Specialties: {meta.specialties.join(', ')}</p>
            )}
            {kind === 'establishments' && (
              <p className="mt-3 text-xs text-subtle">Types: {meta.establishmentTypes.join(', ')}</p>
            )}
          </details>
          <textarea
            value={text}
            onChange={e => {
              setText(e.target.value);
              setFileName('');
              if (rows) reset();
            }}
            rows={8}
            spellCheck={false}
            disabled={running}
            placeholder={columns.join(',')}
            aria-label={`CSV rows for ${kind}`}
            className={cn(inputClass, 'py-2 font-mono text-xs leading-relaxed resize-y')}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button icon={<FileUp className="w-4 h-4" />} onClick={preview} disabled={running || !text.trim()}>
              Check rows
            </Button>
            <Button variant="outline" icon={<Upload className="w-4 h-4" />} onClick={() => fileRef.current?.click()} disabled={running}>
              Choose .csv file
            </Button>
            <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={onFile} />
            {fileName && <span className="text-sm text-subtle truncate">{fileName}</span>}
          </div>
          {problem && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger-ink">
              {problem}
            </p>
          )}
        </div>
      </Card>

      {rows && counts && (
        <Card>
          <CardHeader
            title="2. Review and import"
            description={
              <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
                <span>{plural(rows.length, 'row')}</span>
                <span className="text-success-ink">{counts.ready} ready</span>
                {counts.duplicate > 0 && <span className="text-warning-ink">{counts.duplicate} possible duplicates (skipped unless ticked)</span>}
                {counts.invalid > 0 && <span className="text-danger">{counts.invalid} need fixing</span>}
                {counts.done > 0 && <span className="text-success-ink">{counts.done} created</span>}
                {counts.failed > 0 && <span className="text-danger">{counts.failed} failed</span>}
              </span>
            }
            actions={
              running ? (
                <Button variant="outline" icon={<Square className="w-3.5 h-3.5" />} onClick={() => {
                    cancelRef.current = true;
                  }}>
                  Stop
                </Button>
              ) : (
                <Button icon={<Upload className="w-4 h-4" />} disabled={!queue.length} onClick={run}>
                  Import {plural(queue.length, noun)}
                </Button>
              )
            }
          />
          {running && (
            <div className="px-5 pb-4" role="status" aria-live="polite">
              <div className="flex items-center gap-2 text-sm text-muted mb-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" aria-hidden />
                Importing {Math.min(progress + 1, total)} of {total}…
              </div>
              <div className="h-1.5 rounded-full bg-soft overflow-hidden">
                <div className="h-full bg-primary transition-[width]" style={{ width: `${total ? (progress / total) * 100 : 0}%` }} />
              </div>
            </div>
          )}
          {rows.length === 0 ? (
            <EmptyState title="No rows found" />
          ) : (
            <div className="overflow-x-auto border-t border-soft">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-subtle">
                    <th scope="col" className="pl-5 pr-2 py-2.5 w-10">
                      <span className="sr-only">Include</span>
                    </th>
                    <th scope="col" className="px-2 py-2.5 font-medium w-12">Row</th>
                    <th scope="col" className="px-2 py-2.5 font-medium">{kind === 'establishments' ? 'Establishment' : 'Doctor'}</th>
                    <th scope="col" className="px-2 pr-5 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soft">
                  {rows.map(row => {
                    const result = results.get(row.line);
                    const state = status(row, result);
                    const locked = running || state === 'invalid' || state === 'done';
                    return (
                      <tr key={row.line} className={cn('align-top', state === 'invalid' && 'bg-danger-soft/30', state === 'done' && 'bg-success-soft/30')}>
                        <td className="pl-5 pr-2 py-3">
                          <input
                            type="checkbox"
                            className="w-4 h-4 accent-primary disabled:opacity-40"
                            checked={selected.has(row.line) && state !== 'invalid'}
                            disabled={locked}
                            onChange={() => toggle(row.line)}
                            aria-label={`Include row ${row.line}, ${row.label}`}
                          />
                        </td>
                        <td className="px-2 py-3 text-subtle tabular-nums">{row.line}</td>
                        <td className="px-2 py-3 min-w-56">
                          {result?.ok ? (
                            <Link to={`/${kind}/${result.id}`} className="font-medium text-ink hover:text-primary">
                              {row.label}
                            </Link>
                          ) : (
                            <p className="font-medium text-ink">{row.label}</p>
                          )}
                          <p className="text-xs text-subtle">
                            <Details row={row} kind={kind} directory={directory} />
                          </p>
                        </td>
                        <td className="px-2 pr-5 py-3 min-w-56">
                          <RowStatus row={row} result={result} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

const ImportView = ({ directory }: { directory: Directory }) => {
  const meta = useMeta();
  const [params, setParams] = useSearchParams();
  const tab: ImportKind = params.get('tab') === 'doctors' ? 'doctors' : 'establishments';

  return (
    <>
      <PageHeader
        title="Bulk import"
        subtitle="Add many establishments or doctors from a CSV file. Import establishments first so doctors can refer to them."
        actions={
          <Segmented
            label="Import type"
            value={tab}
            onChange={value => setParams(value === 'establishments' ? {} : { tab: value }, { replace: true })}
            options={[
              { value: 'establishments', label: 'Establishments' },
              { value: 'doctors', label: 'Doctors' }
            ]}
          />
        }
      />
      {(['establishments', 'doctors'] as const).map(kind => (
        <div key={kind} hidden={tab !== kind}>
          <ImportPanel kind={kind} directory={directory} meta={meta} />
        </div>
      ))}
    </>
  );
};

export const ImportPage = () => <WithDirectory>{directory => <ImportView directory={directory} />}</WithDirectory>;
