export function CommentNumber({ number }: { number: number }) {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-t-[12px] rounded-br-[12px] rounded-bl-[4px] bg-out text-xs font-bold text-out-foreground tabular-nums">
      {number}
    </span>
  );
}
