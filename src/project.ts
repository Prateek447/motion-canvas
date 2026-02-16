import {makeProject} from '@motion-canvas/core';

import example from './scenes/example?scene';
import useEffectScene from './scenes/useEffect?scene';
import inorderTraversal from './scenes/inorderTraversal?scene';
import bubbleSort from './scenes/bubbleSort?scene';
import dijkstra from './scenes/dijkstra?scene';
import javaVariables from './scenes/javaVariables?scene';

import audio from './audio/tree/dijakshtra.mp3';

export default makeProject({
  experimentalFeatures: true,
  scenes: [dijkstra],
  audio,
});
