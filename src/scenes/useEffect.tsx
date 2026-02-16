import {
  makeScene2D,
  Code,
  word,
  replace,
  LezerHighlighter,
} from '@motion-canvas/2d';
import { createRef, waitFor } from '@motion-canvas/core';
import { parser } from '@lezer/javascript';
import { HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Custom code colors (you can edit these)
const codeHighlightStyle = HighlightStyle.define([
  { tag: t.keyword, color: '#c678dd' },
  { tag: [t.function(t.variableName), t.definition(t.variableName)], color: '#0096FF' },
  { tag: [t.variableName], color: '#e06c75' },
  { tag: [t.string], color: '#98c379' },
  { tag: [t.number], color: '#d19a66' },
  { tag: [t.comment], color: '#5c6370', fontStyle: 'italic' },
  { tag: [t.brace, t.paren], color: '#abb2bf' },
  { tag: [t.operator], color: '#0096FF' },
  { tag: [t.typeName, t.className], color: '#e5c07b' },
  { tag: [t.propertyName], color: '#0096FF' },
  { tag: [t.tagName], color: '#e06c75' },
  { tag: [t.squareBracket], color: '#abb2bf' },
]);

const jsHighlighter = new LezerHighlighter(
  parser.configure({ dialect: 'jsx' }),
  codeHighlightStyle,
);

export default makeScene2D(function* (view) {
  const code = createRef<Code>();

  view.add(
    <Code
      ref={code}
      highlighter={jsHighlighter}
      fontSize={28}
      offsetX={0}
      x={0}
      y={0}
      code={`useEffect(effect, deps?);`}
    />,
  );

  // --- Script line 1: "So, useEffect takes two arguments. An effect function and an optional dependency array." ---
  // Animation: signature useEffect(effect, deps?) is already on screen
  yield* waitFor(5.5);

  // --- Script line 2: "Here we're syncing the document title to the count. The effect runs after every render." ---
  yield* code().code(
    `useEffect(() => {
  document.title = count;
});`,
    0.6,
  );
  yield* waitFor(5.5);

  // --- Script line 3: "When you add a dependency array with count, the effect only runs when count changes." ---
  yield* code().code.replace(
    word(2, 0, 3),
    '}, [count]);',
    0.5,
  );
  yield* waitFor(5.5);

  // --- Script line 4a: "An empty array means it runs once on mount." — show and hold empty array ---
  yield* code().code(
    `useEffect(() => {
  document.title = count;
}, []);`,
    0.5,
  );
  yield* waitFor(3.5);

  // --- Script line 4b: "Put values in the array to re-run when they change." — now show [count] ---
  yield* code().code.replace(word(2, 2, 2), '[count]', 0.4);
  yield* waitFor(3);

  // --- Script line 5: "For side effects like timers, you return a cleanup function. React runs it on unmount or before re-running the effect." ---
  yield* code().code(
    `useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}, []);`,
    0.6,
  );
  // (inhale) then --- Script line 6: "And that cleanup clears the interval so we don't leak timers." ---
  yield* waitFor(6);

  // Animation: show // cleanup to match "that cleanup clears the interval"
  yield* code().code.edit(0.5)`\
useEffect(() => {
  const id = setInterval(tick, 1000);
  ${replace('return () => clearInterval(id);', 'return () => clearInterval(id);  // cleanup')}
}, []);`;
  // Hold last frame until 36s audio ends
  yield* waitFor(5.5);
});
