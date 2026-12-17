export type SongStatusValue = { text: string; error: string | null };

type Props = { status: SongStatusValue };

/** Shows the parse result of the score: note counts, or the load error and the out-of-range warning. */
export function SongStatus({ status }: Props): React.JSX.Element {
  return (
    <div className="status" role="status">
      {status.error ? <span className="bad">{status.error}</span> : <span>{status.text}</span>}
    </div>
  );
}
