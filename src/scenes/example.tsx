import {makeScene2D, Code, word, lines, remove, replace, insert} from '@motion-canvas/2d';
import {createRef, waitFor, all} from '@motion-canvas/core';

import { LezerHighlighter} from '@motion-canvas/2d';
import {parser} from '@lezer/java';

Code.defaultHighlighter = new LezerHighlighter(parser);

export default makeScene2D(function* (view) {
  const code = createRef<Code>();

  view.add(
    <Code
      ref={code}
      fontSize={28}
      offsetX={-1}
      x={-400}
      code={`\
void example() {
  int number = 9;
  System.out.println(number);
}`}
    />,
  );

  yield* code().code('int nine = 9;', 0.6).wait(0.6).back(0.6).wait(0.6);


  // append immediately
  code().code.append(`const one = 1;`);

  // animate using the signal signature
  yield* code().code.append('\nconst two = 2;', 0.6);

  // animate using the template tag signature
  yield* code().code.append(0.6)`
const three = 3;`;

  // prepend works analogically
  yield* code().code.prepend('// example\n', 0.6);

  yield* waitFor(0.6);

    // insert code at line 2, column 0
    yield* code().code.insert([2, 0], '  return 7;\n', 0.6);

    // replace the word "Hello!" with "Goodbye!"
    yield* code().code.replace(word(1, 15, 6), 'Goodbye!', 0.6);
  
    // remove line 2
    yield* code().code.remove(lines(2), 0.6);
  
    // animate multiple changes at the same time
    yield* all(
      code().code.replace(word(0, 9, 7), 'greet', 0.6),
      code().code.replace(word(1, 15, 8), 'Hello!', 0.6),
    );
  
    yield* waitFor(0.6);

    yield* code().code.edit(0.6)`\
    function example() {
      ${insert(`// This is a comment
      `)}console.log("${replace('Hello!', 'Goodbye!')}");
    ${remove(`  return 7;
    `)}}`;
    
      yield* waitFor(0.6);
});
