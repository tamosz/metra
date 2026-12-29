import { useMemo } from 'react';
import katex from 'katex';

interface MathProps {
  math: string;
}

export function BlockMath({ math }: MathProps) {
  const html = useMemo(
    () => katex.renderToString(math, { displayMode: true, throwOnError: false }),
    [math],
  );
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

export function InlineMath({ math }: MathProps) {
  const html = useMemo(
    () => katex.renderToString(math, { displayMode: false, throwOnError: false }),
    [math],
  );
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
