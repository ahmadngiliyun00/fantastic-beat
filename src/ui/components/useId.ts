import { useRef } from 'preact/hooks';

let counter = 0;

/** Id unik yang stabil selama komponen hidup, untuk menautkan label dan isian. */
export function useId(awalan: string): string {
  const ref = useRef<string | null>(null);
  if (ref.current === null) {
    counter += 1;
    ref.current = `${awalan}-${counter}`;
  }
  return ref.current;
}
