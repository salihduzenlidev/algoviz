let audioCtx = null;
let soundEnabled = true;

function playTone(value, maxVal = 100, type = "sine", duration = 0.045) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const freq = 180 + (value / maxVal) * 620;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (error) {
    console.error("Unable to play audio feedback:", error);
  }
}

document.getElementById("btn-sound").addEventListener("click", (event) => {
  soundEnabled = !soundEnabled;
  event.currentTarget.textContent = soundEnabled ? "🔊 Ses: Açık" : "🔇 Ses: Kapalı";
});

const ALGO_INFO = {
  astar: { title: "A* (A-Star) Sezgisel Yol Bulma Algoritması", desc: "Hedefe olan Manhattan mesafesini hesaba katarak aramayı hedefe yönlendirir. Oyun motorları ve robotik navigasyonda kullanılır.", time: "O(E log V)", space: "O(V)", optimal: "Evet (Ağırlıklı)" },
  dijkstra: { title: "Dijkstra En Kısa Yol Algoritması", desc: "Başlangıçtan tüm yönlere maliyet odaklı genişler. Zorlu zemin maliyetlerini hesaba katarak en düşük maliyetli rotayı bulur.", time: "O((V + E) log V)", space: "O(V)", optimal: "Evet (Ağırlıklı)" },
  bfs: { title: "Breadth-First Search (Genişlik Öncelikli Arama)", desc: "Düğümleri dalga dalga tarar. Ağırlıkları dikkate almaz; eşit maliyetli kenarlarda en az adımlı yolu bulur.", time: "O(V + E)", space: "O(V)", optimal: "Sadece Ağırlıksız" },
  dfs: { title: "Depth-First Search (Derinlik Öncelikli Arama)", desc: "Bir dal boyunca derine iner ve çıkmazlarda geri döner. En kısa yolu garanti etmez.", time: "O(V + E)", space: "O(V)", optimal: "Hayır" },
  quick: { title: "Quick Sort (Hızlı Sıralama)", desc: "Pivot ile diziyi bölümlere ayırıp özyinelemeli sıralar. Ortalama durumda pratiktir.", time: "O(n log n)", space: "O(log n)", optimal: "Kararsız (Unstable)" },
  merge: { title: "Merge Sort (Birleştirmeli Sıralama)", desc: "Diziyi parçalara böler ve sıralı şekilde birleştirir. En kötü durumda O(n log n) performansını korur.", time: "O(n log n)", space: "O(n)", optimal: "Kararlı (Stable)" },
  heap: { title: "Heap Sort (Yığın Sıralaması)", desc: "Diziyi maksimum yığına dönüştürür ve en büyük elemanları sona alır.", time: "O(n log n)", space: "O(1)", optimal: "Kararsız (Unstable)" },
  insertion: { title: "Insertion Sort (Eklemeli Sıralama)", desc: "Her elemanı solundaki sıralı bölümde doğru yerine yerleştirir. Küçük veya neredeyse sıralı dizilerde verimlidir.", time: "O(n²)", space: "O(1)", optimal: "Kararlı (Stable)" },
  selection: { title: "Selection Sort (Seçmeli Sıralama)", desc: "Sıralanmamış bölümdeki en küçük elemanı bulup başa taşır. Takas sayısı azdır.", time: "O(n²)", space: "O(1)", optimal: "Kararsız (Unstable)" },
  bubble: { title: "Bubble Sort (Kabarcık Sıralaması)", desc: "Yan yana duran elemanları karşılaştırıp büyük olanı sağa kaydırır. Büyük dizilerde yavaştır.", time: "O(n²)", space: "O(1)", optimal: "Kararlı (Stable)" }
};

function renderInfoCard(elementId, key) {
  const info = ALGO_INFO[key];
  document.getElementById(elementId).innerHTML = `
    <div class="info-desc"><h3>${info.title}</h3><p>${info.desc}</p></div>
    <div class="info-badges">
      <div class="badge">Zaman Karmaşıklığı<strong>${info.time}</strong></div>
      <div class="badge">Bellek (Space)<strong>${info.space}</strong></div>
      <div class="badge">Özellik<strong>${info.optimal}</strong></div>
    </div>`;
}

const stepEl = document.getElementById("step-count");
const costEl = document.getElementById("cost-count");
const costWrapper = document.getElementById("cost-wrapper");
const timeEl = document.getElementById("time-count");
let abortController = null;

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    let timerId;
    const cleanup = () => signal?.removeEventListener("abort", onAbort);
    const onAbort = () => {
      clearTimeout(timerId);
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };

    timerId = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function stopExecution() {
  abortController?.abort();
}

document.querySelectorAll(".tab-btn").forEach((button) => {
  button.addEventListener("click", () => {
    stopExecution();
    document.querySelectorAll(".tab-btn, .tab-content").forEach((element) => element.classList.remove("active"));
    button.classList.add("active");
    document.getElementById(`${button.dataset.tab}-section`).classList.add("active");
    stepEl.textContent = "0";
    costEl.textContent = "0";
    timeEl.textContent = "0 ms";
    costWrapper.style.display = button.dataset.tab === "pathfinding" ? "inline" : "none";
  });
});

const ROWS = 17, COLS = 35;
let START = { r: 8, c: 5 }, END = { r: 8, c: 29 };
const gridEl = document.getElementById("grid-container");
let grid = [], dragMode = null;
document.getElementById("path-algo").addEventListener("change", (event) => renderInfoCard("path-info-card", event.target.value));
renderInfoCard("path-info-card", "astar");

function updateSpecialCells() {
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const node = grid[r][c];
    node.el.classList.remove("start", "end");
    if ((r === START.r && c === START.c) || (r === END.r && c === END.c)) {
      node.isWall = false;
      node.weight = 1;
      node.el.classList.remove("wall", "weight");
      node.el.textContent = "";
      node.el.classList.add(r === START.r && c === START.c ? "start" : "end");
    }
  }
}

function initGrid() {
  stopExecution();
  gridEl.innerHTML = "";
  grid = [];
  stepEl.textContent = "0";
  costEl.textContent = "0";
  timeEl.textContent = "0 ms";
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      const node = { r, c, el: cell, isWall: false, weight: 1, visited: false, dist: Infinity, fScore: Infinity, parent: null };
      cell.addEventListener("mousedown", (event) => {
        event.preventDefault();
        if (abortController) return;
        if (r === START.r && c === START.c) dragMode = "start";
        else if (r === END.r && c === END.c) dragMode = "end";
        else { dragMode = "wall"; toggleWall(node); }
      });
      cell.addEventListener("mouseenter", () => {
        if (!dragMode || abortController) return;
        if (dragMode === "start" && !(r === END.r && c === END.c)) { START = { r, c }; updateSpecialCells(); }
        else if (dragMode === "end" && !(r === START.r && c === START.c)) { END = { r, c }; updateSpecialCells(); }
        else if (dragMode === "wall" && !(r === START.r && c === START.c) && !(r === END.r && c === END.c)) toggleWall(node);
      });
      gridEl.appendChild(cell);
      row.push(node);
    }
    grid.push(row);
  }
  updateSpecialCells();
}

function toggleWall(node) {
  node.isWall = !node.isWall;
  if (node.isWall) { node.weight = 1; node.el.classList.remove("weight"); node.el.textContent = ""; }
  node.el.classList.toggle("wall", node.isWall);
}
window.addEventListener("mouseup", () => { dragMode = null; });

function generateMaze() {
  if (abortController) return;
  initGrid();
  START = { r: 1, c: 1 };
  END = { r: ROWS - 2, c: COLS - 2 };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    grid[r][c].isWall = true;
    grid[r][c].el.classList.add("wall");
  }
  function carve(r, c) {
    grid[r][c].isWall = false;
    grid[r][c].el.classList.remove("wall");
    const dirs = [[0, 2], [0, -2], [2, 0], [-2, 0]].sort(() => Math.random() - 0.5);
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr > 0 && nr < ROWS - 1 && nc > 0 && nc < COLS - 1 && grid[nr][nc].isWall) {
        grid[r + dr / 2][c + dc / 2].isWall = false;
        grid[r + dr / 2][c + dc / 2].el.classList.remove("wall");
        carve(nr, nc);
      }
    }
  }
  carve(1, 1);
  updateSpecialCells();
}

function clearPathOnly() {
  stopExecution();
  stepEl.textContent = "0";
  costEl.textContent = "0";
  timeEl.textContent = "0 ms";
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const node = grid[r][c];
    node.visited = false; node.dist = Infinity; node.fScore = Infinity; node.parent = null;
    node.el.classList.remove("visited", "path");
  }
}

function setPathButtonsState(running) {
  ["btn-run-path", "btn-maze", "btn-add-weights", "btn-clear-walls"].forEach((id) => { document.getElementById(id).disabled = running; });
  document.getElementById("btn-stop-path").disabled = !running;
}

async function runPathfinding() {
  if (abortController) return;
  clearPathOnly();
  abortController = new AbortController();
  const controller = abortController, { signal } = controller;
  setPathButtonsState(true);
  const algo = document.getElementById("path-algo").value;
  const startNode = grid[START.r][START.c];
  const heuristic = (node) => Math.abs(node.r - END.r) + Math.abs(node.c - END.c);
  startNode.dist = 0;
  startNode.fScore = heuristic(startNode);
  const openSet = [startNode];
  let steps = 0, found = false;
  const t0 = performance.now();
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  try {
    while (openSet.length) {
      if (algo === "dijkstra") openSet.sort((a, b) => a.dist - b.dist);
      else if (algo === "astar") openSet.sort((a, b) => a.fScore - b.fScore);
      const curr = algo === "dfs" ? openSet.pop() : openSet.shift();
      if (curr.visited) continue;
      curr.visited = true;
      stepEl.textContent = ++steps;
      timeEl.textContent = `${Math.round(performance.now() - t0)} ms`;
      if (curr.r === END.r && curr.c === END.c) { found = true; break; }
      if (!(curr.r === START.r && curr.c === START.c)) {
        curr.el.classList.add("visited");
        playTone(100 - heuristic(curr) * 2, 100, "sine", 0.03);
        await sleep(10, signal);
      }
      for (const [dr, dc] of dirs) {
        const nr = curr.r + dr, nc = curr.c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        const next = grid[nr][nc];
        if (next.visited || next.isWall) continue;
        const newDist = curr.dist + ((algo === "dijkstra" || algo === "astar") ? next.weight : 1);
        if (algo === "bfs" || algo === "dfs") {
          if (!openSet.includes(next)) { next.parent = curr; next.dist = newDist; openSet.push(next); }
        } else if (newDist < next.dist) {
          next.dist = newDist;
          next.fScore = newDist + (algo === "astar" ? heuristic(next) : 0);
          next.parent = curr;
          openSet.push(next);
        }
      }
    }
    if (found) {
      let totalCost = 0;
      const pathNodes = [];
      let current = grid[END.r][END.c];
      while (current && !(current.r === START.r && current.c === START.c)) {
        totalCost += current.weight;
        pathNodes.unshift(current);
        current = current.parent;
      }
      costEl.textContent = totalCost;
      for (let i = 0; i < pathNodes.length; i++) {
        if (!(pathNodes[i].r === END.r && pathNodes[i].c === END.c)) {
          pathNodes[i].el.classList.add("path");
          playTone(i, pathNodes.length, "triangle", 0.05);
          await sleep(22, signal);
        }
      }
    }
  } catch (error) {
    if (error.name !== "AbortError") console.error(error);
  } finally {
    if (abortController === controller) abortController = null;
    setPathButtonsState(false);
  }
}

document.getElementById("btn-run-path").addEventListener("click", runPathfinding);
document.getElementById("btn-stop-path").addEventListener("click", stopExecution);
document.getElementById("btn-maze").addEventListener("click", generateMaze);
document.getElementById("btn-add-weights").addEventListener("click", () => {
  if (abortController) return;
  clearPathOnly();
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const node = grid[r][c];
    if ((r === START.r && c === START.c) || (r === END.r && c === END.c) || node.isWall) continue;
    if (Math.random() < 0.22) { node.weight = 5; node.el.classList.add("weight"); node.el.textContent = "5"; }
  }
});
document.getElementById("btn-reset-path").addEventListener("click", clearPathOnly);
document.getElementById("btn-clear-walls").addEventListener("click", initGrid);

const barsEl = document.getElementById("bars-container");
let array = [];
document.getElementById("sort-algo").addEventListener("change", (event) => renderInfoCard("sort-info-card", event.target.value));
renderInfoCard("sort-info-card", "quick");

function generateArray() {
  stopExecution();
  const size = Number(document.getElementById("sort-size").value);
  barsEl.innerHTML = "";
  array = [];
  stepEl.textContent = "0";
  timeEl.textContent = "0 ms";
  for (let i = 0; i < size; i++) {
    const val = Math.floor(Math.random() * 90) + 10;
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = `${val}%`;
    barsEl.appendChild(bar);
    array.push({ val, el: bar });
  }
}

async function executeSortAlgorithm(algo, arr, getDelay, signal, onStep, withSound = true) {
  const swap = (i, j) => {
    [arr[i].val, arr[j].val] = [arr[j].val, arr[i].val];
    arr[i].el.style.height = `${arr[i].val}%`;
    arr[j].el.style.height = `${arr[j].val}%`;
  };
  async function quickSort(low, high) {
    if (low >= high) { if (low === high) arr[low].el.classList.add("sorted"); return; }
    const pivotVal = arr[high].val;
    arr[high].el.classList.add("pivot");
    let i = low;
    for (let j = low; j < high; j++) {
      arr[j].el.classList.add("compare"); onStep(); if (withSound) playTone(arr[j].val);
      await sleep(getDelay(), signal);
      if (arr[j].val < pivotVal) { swap(i, j); i++; }
      arr[j].el.classList.remove("compare");
    }
    swap(i, high); arr[high].el.classList.remove("pivot"); arr[i].el.classList.add("sorted");
    await quickSort(low, i - 1); await quickSort(i + 1, high);
  }
  async function mergeSort(leftIndex, rightIndex) {
    if (leftIndex >= rightIndex) return;
    const mid = Math.floor((leftIndex + rightIndex) / 2);
    await mergeSort(leftIndex, mid); await mergeSort(mid + 1, rightIndex);
    const left = arr.slice(leftIndex, mid + 1).map((item) => item.val);
    const right = arr.slice(mid + 1, rightIndex + 1).map((item) => item.val);
    let i = 0, j = 0, k = leftIndex;
    while (i < left.length && j < right.length) {
      arr[k].el.classList.add("compare"); onStep(); if (withSound) playTone(arr[k].val);
      await sleep(getDelay(), signal);
      arr[k].val = left[i] <= right[j] ? left[i++] : right[j++];
      arr[k].el.style.height = `${arr[k].val}%`;
      arr[k].el.classList.remove("compare");
      if (leftIndex === 0 && rightIndex === arr.length - 1) arr[k].el.classList.add("sorted");
      k++;
    }
    while (i < left.length) { arr[k].val = left[i++]; arr[k].el.style.height = `${arr[k].val}%`; if (leftIndex === 0 && rightIndex === arr.length - 1) arr[k].el.classList.add("sorted"); k++; }
    while (j < right.length) { arr[k].val = right[j++]; arr[k].el.style.height = `${arr[k].val}%`; if (leftIndex === 0 && rightIndex === arr.length - 1) arr[k].el.classList.add("sorted"); k++; }
  }
  async function heapSort() {
    const n = arr.length;
    async function heapify(size, root) {
      let largest = root, left = 2 * root + 1, right = 2 * root + 2;
      if (left < size && arr[left].val > arr[largest].val) largest = left;
      if (right < size && arr[right].val > arr[largest].val) largest = right;
      if (largest !== root) {
        arr[root].el.classList.add("compare"); arr[largest].el.classList.add("compare"); onStep();
        if (withSound) playTone(arr[largest].val);
        await sleep(getDelay(), signal); swap(root, largest);
        arr[root].el.classList.remove("compare"); arr[largest].el.classList.remove("compare");
        await heapify(size, largest);
      }
    }
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) await heapify(n, i);
    for (let i = n - 1; i > 0; i--) { swap(0, i); arr[i].el.classList.add("sorted"); await heapify(i, 0); }
    if (n) arr[0].el.classList.add("sorted");
  }
  if (algo === "quick") await quickSort(0, arr.length - 1);
  else if (algo === "merge") await mergeSort(0, arr.length - 1);
  else if (algo === "heap") await heapSort();
  else if (algo === "bubble") {
    for (let i = 0; i < arr.length; i++) {
      for (let j = 0; j < arr.length - i - 1; j++) {
        arr[j].el.classList.add("compare"); arr[j + 1].el.classList.add("compare"); onStep(); if (withSound) playTone(arr[j].val);
        await sleep(getDelay(), signal);
        if (arr[j].val > arr[j + 1].val) swap(j, j + 1);
        arr[j].el.classList.remove("compare"); arr[j + 1].el.classList.remove("compare");
      }
      arr[arr.length - i - 1].el.classList.add("sorted");
    }
  } else if (algo === "selection") {
    for (let i = 0; i < arr.length; i++) {
      let minIdx = i;
      for (let j = i + 1; j < arr.length; j++) {
        arr[j].el.classList.add("compare"); onStep(); if (withSound) playTone(arr[j].val);
        await sleep(getDelay(), signal);
        if (arr[j].val < arr[minIdx].val) minIdx = j;
        arr[j].el.classList.remove("compare");
      }
      swap(i, minIdx); arr[i].el.classList.add("sorted");
    }
  } else if (algo === "insertion" && arr.length) {
    arr[0].el.classList.add("sorted");
    for (let i = 1; i < arr.length; i++) {
      let j = i;
      while (j > 0 && arr[j - 1].val > arr[j].val) {
        arr[j].el.classList.add("compare"); onStep(); if (withSound) playTone(arr[j].val);
        await sleep(getDelay(), signal); swap(j, j - 1); arr[j].el.classList.remove("compare"); j--;
      }
      for (let k = 0; k <= i; k++) arr[k].el.classList.add("sorted");
    }
  }
}

async function runSorting() {
  if (abortController) return;
  abortController = new AbortController();
  const controller = abortController, { signal } = controller;
  document.getElementById("btn-run-sort").disabled = true;
  document.getElementById("btn-new-array").disabled = true;
  document.getElementById("sort-size").disabled = true;
  document.getElementById("btn-stop-sort").disabled = false;
  array.forEach((bar) => bar.el.classList.remove("sorted", "compare", "pivot"));
  const algo = document.getElementById("sort-algo").value;
  let steps = 0;
  const t0 = performance.now();
  const getDelay = () => 155 - Number(document.getElementById("sort-speed").value);
  try {
    await executeSortAlgorithm(algo, array, getDelay, signal, () => {
      stepEl.textContent = ++steps;
      timeEl.textContent = `${Math.round(performance.now() - t0)} ms`;
    });
    for (let i = 0; i < array.length; i++) {
      array[i].el.classList.add("sorted"); playTone(array[i].val, 100, "triangle", 0.03); await sleep(8, signal);
    }
  } catch (error) {
    if (error.name !== "AbortError") console.error(error);
  } finally {
    if (abortController === controller) abortController = null;
    document.getElementById("btn-run-sort").disabled = false;
    document.getElementById("btn-new-array").disabled = false;
    document.getElementById("sort-size").disabled = false;
    document.getElementById("btn-stop-sort").disabled = true;
  }
}
document.getElementById("sort-size").addEventListener("input", generateArray);
document.getElementById("btn-new-array").addEventListener("click", generateArray);
document.getElementById("btn-run-sort").addEventListener("click", runSorting);
document.getElementById("btn-stop-sort").addEventListener("click", stopExecution);

let raceArr1 = [], raceArr2 = [];
function initRaceArrays() {
  stopExecution();
  const c1 = document.getElementById("race-bars-1"), c2 = document.getElementById("race-bars-2");
  c1.innerHTML = ""; c2.innerHTML = ""; raceArr1 = []; raceArr2 = [];
  document.getElementById("race-steps-1").textContent = "0";
  document.getElementById("race-steps-2").textContent = "0";
  document.getElementById("race-status-1").textContent = "Hazır";
  document.getElementById("race-status-2").textContent = "Hazır";
  for (let i = 0; i < 40; i++) {
    const val = Math.floor(Math.random() * 90) + 10;
    const b1 = document.createElement("div"), b2 = document.createElement("div");
    b1.className = "bar"; b2.className = "bar"; b1.style.height = `${val}%`; b2.style.height = `${val}%`;
    c1.appendChild(b1); c2.appendChild(b2); raceArr1.push({ val, el: b1 }); raceArr2.push({ val, el: b2 });
  }
}
async function runRace() {
  if (abortController) return;
  abortController = new AbortController();
  const controller = abortController, { signal } = controller;
  document.getElementById("btn-run-race").disabled = true;
  document.getElementById("btn-new-race").disabled = true;
  document.getElementById("btn-stop-race").disabled = false;
  const a1 = document.getElementById("race-algo-1").value, a2 = document.getElementById("race-algo-2").value;
  document.getElementById("race-title-1").textContent = ALGO_INFO[a1].title.split(" (")[0];
  document.getElementById("race-title-2").textContent = ALGO_INFO[a2].title.split(" (")[0];
  document.getElementById("race-status-1").textContent = "Çalışıyor...";
  document.getElementById("race-status-2").textContent = "Çalışıyor...";
  let s1 = 0, s2 = 0;
  const t0 = performance.now();
  const p1 = executeSortAlgorithm(a1, raceArr1, () => 18, signal, () => {
    document.getElementById("race-steps-1").textContent = ++s1;
  }, true).then(() => { document.getElementById("race-status-1").textContent = `Bitti (${Math.round(performance.now() - t0)} ms)`; });
  const p2 = executeSortAlgorithm(a2, raceArr2, () => 18, signal, () => {
    document.getElementById("race-steps-2").textContent = ++s2;
  }, false).then(() => { document.getElementById("race-status-2").textContent = `Bitti (${Math.round(performance.now() - t0)} ms)`; });
  try { await Promise.all([p1, p2]); }
  catch (error) { if (error.name !== "AbortError") console.error(error); }
  finally {
    if (abortController === controller) abortController = null;
    document.getElementById("btn-run-race").disabled = false;
    document.getElementById("btn-new-race").disabled = false;
    document.getElementById("btn-stop-race").disabled = true;
  }
}
document.getElementById("btn-new-race").addEventListener("click", initRaceArrays);
document.getElementById("btn-run-race").addEventListener("click", runRace);
document.getElementById("btn-stop-race").addEventListener("click", stopExecution);

initGrid();
generateArray();
initRaceArrays();
