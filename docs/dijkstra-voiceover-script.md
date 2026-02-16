# Dijkstra Scene — Voiceover Script (LLM / TTS)

Copy-paste this narration for the [Dijkstra scene](../src/scenes/dijkstra.tsx). Time events: **kf0–kf24**, **endSection** in [dijkstra.meta](../src/scenes/dijkstra.meta). Sync by dragging event pills in the Motion Canvas editor to match your recorded or generated audio.

**Pause tags:** `[breath]` = short breath; `[pause 0.3s]` / `[pause 0.5s]` / `[pause 1s]` = timed pause; `[silence 2s]` = longer pause. For SSML use e.g. `<break time="0.5s"/>`.

---

## Script

**[kf0]**  
In this video we use Dijkstra’s algorithm to find the shortest travel time from town A to town B. [pause 0.5s] We’ll see the graph, a distance table, and the pseudocode side by side.

**[kf1–kf2]**  
[pause 0.3s] We start by setting the distance to the source to zero. [breath] That’s this line: dist of source equals zero.

**[kf3]**  
[pause 0.3s] All other towns start at infinity. [breath] So we loop over every vertex and set dist of v to INF.

**[kf4]**  
[pause 0.3s] We keep going until the destination is in the explored set. [breath] So: while the destination is not explored, we run the main loop.

**[kf5]**  
[pause 0.3s] Inside the loop we need to pick the unexplored town with the smallest distance. [breath] So we set u to minus one and minD to INF, then we’ll find the minimum.

**[kf6]**  
[pause 0.3s] This inner loop finds that minimum: for each vertex v, if v is not explored and its distance is less than minD, we update minD and set u to v.

**[kf7]**  
[pause 0.3s] We’ve chosen a town. [breath] Now we add u to the explored set. [pause 0.3s] Here we’re updating from A: we look at its neighbors. [breath] First, the edge from A to C with weight 3. So C gets distance 3, and F gets distance 2.

**[kf8]**  
[pause 0.3s] We compute the alternative distance: dist of u plus the edge weight.

**[kf9]**  
[pause 0.3s] If that’s less than the current distance to v, we update dist of v and set prev of v to u. [breath] We’re still updating from A; we’ve just updated F.

**[kf10]**  
[pause 0.3s] We’re done with A. [breath] We mark A as explored.

**[kf11]**  
[pause 0.5s] Now we pick the next unexplored node with smallest distance. That’s F with distance 2. [breath] We mark F explored and update from F: F’s neighbors get new distances — G becomes 7, B becomes 8, E becomes 5.

**[kf12]**  
[pause 0.3s] We consider the edge from F to G: weight 5, so G gets 7.

**[kf13]**  
[pause 0.3s] Edge from F to B: B gets 8.

**[kf14]**  
[pause 0.3s] Edge from F to E: E gets 5.

**[kf15]**  
[pause 0.3s] F is fully explored.

**[kf16]**  
[pause 0.5s] Next we take C, with distance 3. [breath] We mark C explored and update from C: C to D gives D distance 7, C to E gives E the better distance 4.

**[kf17]**  
[pause 0.3s] Updating D from C.

**[kf18]**  
[pause 0.3s] Updating E from C to 4.

**[kf19]**  
[pause 0.3s] C is fully explored.

**[kf20]**  
[pause 0.5s] We take E next, with distance 4. [breath] We’re updating from E.

**[kf21]**  
[pause 0.3s] The edge from E to B gives B a new shortest distance: 6. [breath] So B is updated to 6.

**[kf22]**  
[pause 0.3s] E is fully explored.

**[kf23]**  
[pause 0.5s] Finally we take B. B is the destination, so we stop. [breath] The shortest time from A to B is 6. [pause 0.3s] Done: 6 min A to B.

**[kf24]**  
[pause 0.5s] That’s Dijkstra: we always expand the closest unexplored town and relax its edges until the destination is reached.

**[endSection]**  
[silence 2s] If you found this helpful, please follow us for more coding and data structure videos. [pause 1s] Thank you for watching.
