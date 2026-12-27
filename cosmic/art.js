globalThis.CosmicOwlGiftArt = {"scale":4,"rim":123.33333333333333,"atlas":"/assets/hoot/gift-trackers/atlas.png","sprites":{"moon":[0,0,160,160],"moon-empty":[160,0,160,160],"direction":[320,0,160,160],"future":[480,0,160,160],"passed":[640,0,160,160],"direction-reversed":[800,0,160,160],"counted:stars-earned":[0,160,160,160],"gaze:stars-earned":[160,160,160,160],"counted:stardust-earned":[320,160,160,160],"gaze:stardust-earned":[480,160,160,160],"counted:gifts-activated":[640,160,160,160],"gaze:gifts-activated":[800,160,160,160],"counted:challenges-progressed":[0,320,160,160],"gaze:challenges-progressed":[160,320,160,160],"counted:current-clarity":[320,320,160,160],"gaze:current-clarity":[480,320,160,160],"star":[640,320,112,112],"digit:0":[800,320,65,64],"digit:1":[0,480,40,60],"digit:2":[160,480,54,61],"digit:3":[320,480,53,101],"digit:4":[480,480,61,88],"digit:5":[640,480,47,103],"digit:6":[800,480,62,100],"digit:7":[0,640,58,102],"digit:8":[160,640,65,88],"digit:9":[320,640,62,100]},"digits":{"0":{"x":1.0,"y":-59.0,"advance":67.0},"1":{"x":3.0,"y":-57.0,"advance":46.0},"2":{"x":2.0,"y":-58.5,"advance":57.0},"3":{"x":1.0,"y":-60.5,"advance":55.5},"4":{"x":1.0,"y":-59.0,"advance":64.0},"5":{"x":6.0,"y":-62.0,"advance":57.5},"6":{"x":2.0,"y":-95.0,"advance":65.0},"7":{"x":-1.0,"y":-60.5,"advance":60.5},"8":{"x":2.0,"y":-83.5,"advance":68.5},"9":{"x":1.0,"y":-59.0,"advance":65.0}},"kerning":{"00":0.0,"01":0.0,"02":0.0,"03":0.0,"04":0.0,"05":0.0,"06":0.0,"07":0.0,"08":0.0,"09":0.0,"10":0.0,"11":0.0,"12":0.0,"13":0.0,"14":0.0,"15":0.0,"16":0.0,"17":0.0,"18":0.0,"19":0.0,"20":0.0,"21":0.0,"22":0.0,"23":0.0,"24":0.0,"25":0.0,"26":0.0,"27":0.0,"28":0.0,"29":0.0,"30":0.0,"31":0.0,"32":0.0,"33":0.0,"34":0.0,"35":0.0,"36":0.0,"37":0.0,"38":0.0,"39":0.0,"40":0.0,"41":0.0,"42":0.0,"43":0.0,"44":0.0,"45":0.0,"46":0.0,"47":0.0,"48":0.0,"49":0.0,"50":0.0,"51":0.0,"52":0.0,"53":0.0,"54":0.0,"55":0.0,"56":0.0,"57":0.0,"58":0.0,"59":0.0,"60":0.0,"61":0.0,"62":0.0,"63":0.0,"64":0.0,"65":0.0,"66":0.0,"67":0.0,"68":0.0,"69":0.0,"70":0.0,"71":0.0,"72":0.0,"73":0.0,"74":0.0,"75":0.0,"76":0.0,"77":0.0,"78":0.0,"79":0.0,"80":0.0,"81":0.0,"82":0.0,"83":0.0,"84":0.0,"85":0.0,"86":0.0,"87":0.0,"88":0.0,"89":0.0,"90":0.0,"91":0.0,"92":0.0,"93":0.0,"94":0.0,"95":0.0,"96":0.0,"97":0.0,"98":0.0,"99":0.0}};

(function (root) {
  "use strict";
  const NAMES = {
    "bounding-light": "Bounding Light",
    "burrows-shelter": "Burrow's Shelter",
    "stardust-wake": "Stardust Wake",
    "steady-strides": "Steady Strides",
    "trail-of-the-hare": "Trail of the Hare",
    "hare-hidden-step": "Hare's Hidden Step (Hare Legacy)",
  };
  const STATES = { ready: "Kindled", active: "Shining", used: "Faded" };
  const DECODE_TIMEOUT_MS = 20000;
  const MAX_DECODE_PROMOTIONS = 8;
  const readyDecodes = [];
  let decoding = Promise.resolve(), promotions = 0;
  function decodeNext() {
    // Recheck the selected figure at admission. Even a hidden layer can be
    // required for its first frame. Give the oldest waiter a regular turn.
    // Workshop stays visible until the requested board has a complete first frame.
    const doc = root.document;
    const requested = doc?.getElementById?.("hare-board-tab")?.getAttribute("aria-busy") === "true"
      && doc.getElementById(doc.documentElement.dataset.boardTab)?.getAttribute("aria-controls");
    const returning = requested && doc.getElementById(requested);
    const priority = promotions < MAX_DECODE_PROMOTIONS
      ? readyDecodes.findIndex(({ figure }) => figure?.isConnected &&
          (returning ? returning.contains(figure) : !figure.closest("[hidden]")))
      : -1;
    promotions = priority > 0 ? promotions + 1 : 0;
    const [next] = readyDecodes.splice(Math.max(0, priority), 1);
    return next.run();
  }
  function decodePreparedImage(image, figure) {
    let timer, admit, expired = false;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        expired = true;
        reject(new Error(`Decoding timed out after ${DECODE_TIMEOUT_MS / 1000}s.`));
      }, DECODE_TIMEOUT_MS);
    });
    const work = new Promise((resolve, reject) => {
      function enqueue() {
        function run() {
          const decode = Promise.resolve().then(() => {
            if (expired) throw new Error("Image decoding expired before admission.");
            return image.decode();
          });
          return Promise.race([decode, deadline]).then(resolve, reject);
        }
        readyDecodes.push({ figure: figure ?? image.closest?.("figure"), run });
        decoding = decoding.then(decodeNext);
      }
      // Serialize decoding, not downloading: another board's missing bytes must not hold ready art.
      if (image.complete !== false) enqueue();
      else {
        admit = () => {
          image.removeEventListener("load", admit);
          image.removeEventListener("error", admit);
          enqueue();
        };
        image.addEventListener("load", admit);
        image.addEventListener("error", admit);
      }
    });
    return Promise.race([work, deadline]).finally(() => {
      clearTimeout(timer);
      if (admit) {
        image.removeEventListener("load", admit);
        image.removeEventListener("error", admit);
      }
    });
  }
  const OWL_DURATIONS = { "an-eye-for-starlight": "eye", "night-watch": "nightWatch",
    foresight: "foresight", "three-perspectives": "perspectives" };
  function canFade(id) {
    return !["trail-of-the-hare", "hoot-and-behold", "a-little-swivel", ...Object.keys(OWL_DURATIONS)].includes(id);
  }
  function owlStatus(runtime, id, activations = 0) {
    if (runtime.giftStates?.[id]) return runtime.giftStates[id];
    if (Object.hasOwn(OWL_DURATIONS, id)) {
      return BigInt(runtime[OWL_DURATIONS[id]]?.remaining || "0") > 0n ? "active" : "ready";
    }
    return (id === "hoot-and-behold" ? activations > 0 : id === "a-little-swivel" && !!runtime.swivel) ? "active" : "ready";
  }
  const NIGHT_LABELS = { "burrows-shelter": "Protected nights remaining", "bounding-light": "Bounding Light nights remaining",
    "stardust-wake": "Stardust Wake nights remaining", "steady-strides": "Steady Strides nights remaining" };
  function nightError(gift) {
    if (!gift || (!NIGHT_LABELS[gift.id]) || (gift.id !== "burrows-shelter" && gift.remaining === undefined && gift.state !== "active")) return "";
    if (gift.id === "steady-strides" && gift.remaining === undefined) return "";
    return typeof gift.remaining !== "string" || !/^[0-9]+$/.test(gift.remaining.trim())
      || gift.remaining.length > 256
      ? `${NAMES[gift.id]}: enter a nonnegative whole number of nights remaining.` : "";
  }
  function drawNightIcons(context, gift, nights = 3) {
    for (let index = 0; index < nights; index++) {
      const x = 10 + index * 20, lit = index < Number(gift.remaining);
      if (index === nights - 1 && Number(gift.remaining) > nights) {
        const extra = `+${BigInt(gift.remaining.trim()) - BigInt(nights - 1)}`;
        context.save(); context.font = "bold 12px sans-serif"; context.textAlign = "center";
        context.textBaseline = "middle"; context.fillStyle = "#95dcf2";
        context.fillText(extra.length > 3 ? "+\u2026" : extra, x, 10, 20); context.restore();
        continue;
      }
      drawNightMarker(context, x, 10, lit ? { success: true } : null);
    }
  }
  function drawSteady(context, steadyStrides, remaining) {
    const firstNight = Math.max(0, steadyStrides.length - (remaining > 0n ? 4 : 5));
    for (let index = 0; index < 5; index++) {
      const night = steadyStrides[firstNight + index];
      const [x, y] = [[10, 10], [30, 10], [50, 10], [20, 30], [40, 30]][index];
      drawNightMarker(context, x, y, night);
    }
    return firstNight;
  }
  function drawCycleDirection(context, reversed) {
    const sign = reversed ? -1 : 1, start = -Math.PI / 2, end = start + sign * Math.PI * 1.7;
    const x = 16 + 8 * Math.cos(end), y = 12 + 8 * Math.sin(end);
    const tangent = end + sign * Math.PI / 2;
    context.strokeStyle = context.fillStyle = "#95dcf2"; context.lineWidth = 2;
    context.beginPath(); context.arc(16, 12, 8, start, end, reversed); context.stroke();
    context.beginPath(); context.moveTo(x + 3 * Math.cos(tangent), y + 3 * Math.sin(tangent));
    for (const side of [-1, 1]) context.lineTo(x - 3 * Math.cos(tangent) + side * 3 * Math.sin(tangent),
      y - 3 * Math.sin(tangent) - side * 3 * Math.cos(tangent));
    context.closePath(); context.fill();
  }
  const STATE_DESCRIPTIONS = {
    ready: "Kindled: may be activated. Rekindling restores a Faded Guardian Gift to Kindled, not Shining.",
    active: "Shining: in use. Activating a Kindled Guardian Gift makes it Shining.",
    used: "Faded: awaiting rekindling. Rekindle it to restore Kindled without activating it.",
  };
  function assetSource(id, state) {
    const variant = state === "used" ? "spent" : state === "ready" && id !== "hare-hidden-step" ? "available" : state;
    const name = id === "hare-hidden-step" ? "hare-legacy" : id;
    return `/assets/boards/abilities/${name}-${variant}.png`;
  }
  function changeState(gift, state) {
    if (!gift || !Object.hasOwn(STATES, state)) throw new Error("Choose an existing Guardian Gift and state.");
    gift.state = state;
  }
  function headingArt(heading, image) {
    heading.querySelector(".gift-heading-art")?.remove();
    if (!(image instanceof HTMLCanvasElement || image instanceof HTMLImageElement)) return;
    if (image instanceof HTMLImageElement && (!image.complete || !image.naturalWidth)) return;
    if (!image.width || !image.height) return;
    const tile = document.createElement("canvas");
    tile.className = "gift-heading-art";
    tile.setAttribute("aria-hidden", "true");
    tile.width = tile.height = 64;
    const paint = tile.getContext("2d");
    if (!paint) return;
    paint.drawImage(image, 0, 0, tile.width, tile.height);
    heading.prepend(tile);
  }
  function visibilityChoice(id, text, checked, onChange, icon = null) {
    const label = document.createElement("label"), input = document.createElement("input");
    input.type = "checkbox"; input.value = id; input.checked = checked;
    input.addEventListener("change", () => onChange(input));
    label.append(input);
    if (icon) {
      const image = icon.cloneNode();
      image.className = "owl-gift-choice-art"; image.width = image.height = 36; image.alt = "";
      label.append(image);
    }
    label.append(document.createTextNode(text));
    return label;
  }
  function stateChoices(append, gift, change) {
    for (const [state, label] of Object.entries(STATES)) {
      const button = append(label, () => change(state));
      button.dataset.giftStatus = state;
      // A disabled choice cannot take focus; native blur can dismiss the menu.
      button.addEventListener("pointerdown", event => {
        if (button.matches(":disabled")) event.preventDefault();
      });
      button.setAttribute("aria-pressed", String(gift.state === state));
      button.setAttribute("aria-description", STATE_DESCRIPTIONS[state]);
    }
  }
  function statusEntry(container, done) {
    return container.querySelector('[data-gift-status][aria-pressed="true"]:enabled') ?? done;
  }
  function moreCorrections(container, nodes) {
    const details = document.createElement("details"), summary = document.createElement("summary");
    details.className = "menu-more-corrections";
    summary.textContent = nodes.length === 1 && nodes[0].dataset?.correction === "duration"
      ? "Adjust nights" : "More corrections";
    details.append(summary, ...nodes); container.append(details);
    return details;
  }
  function inlineNumber({ target, input, commit, cancel }) {
    const editor = document.createElement("div");
    editor.className = "board-inline-number";
    const host = target.closest("svg")?.parentElement ?? target.parentElement;
    // A commit can detach the opener before focus returns. Other panels reuse its label.
    const scope = target.closest("[role=tabpanel], section") ?? host;
    const box = target.getBoundingClientRect(), parent = host.getBoundingClientRect();
    const bounds = target.dataset.numberBounds ? JSON.parse(target.dataset.numberBounds)
      : { x: 0, y: 0, width: 1, height: 1 };
    Object.assign(editor.style, {
      left: `${(box.left + bounds.x * box.width - parent.left) / parent.width * 100}%`,
      top: `${(box.top + bounds.y * box.height - parent.top) / parent.height * 100}%`,
      width: `${bounds.width * box.width / parent.width * 100}%`,
      height: `${bounds.height * box.height / parent.height * 100}%`,
    });
    const home = input.parentElement, next = input.nextSibling;
    target.dataset.inlineEditing = "true";
    editor.append(input); host.append(editor);
    let finishing = false;
    async function finish(abandon = false, returnFocus = false) {
      if (finishing) return;
      if (!abandon && !input.reportValidity()) return;
      finishing = true;
      const saved = await (abandon ? cancel() : commit());
      if (saved === false) { finishing = false; input.focus(); return; }
      document.removeEventListener("pointerdown", outside, true);
      input.removeEventListener("blur", blur);
      if (home) {
        if (next?.parentElement === home) home.insertBefore(input, next); else home.append(input);
      }
      delete target.dataset.inlineEditing;
      editor.remove();
      if (returnFocus) restoreFocus();
    }
    function restoreFocus() {
      // A commit may redraw the board a few frames later; follow the opener to its replacement until focus settles.
      const label = target.getAttribute("aria-label");
      const until = performance.now() + 1000;
      let last = null;
      const opener = () => target.isConnected ? target : label
        ? [...scope.querySelectorAll("[aria-label]")].find(node => node.getAttribute("aria-label") === label) : null;
      const attempt = () => {
        const active = document.activeElement;
        if (last && active !== last && active && active !== document.body) return;
        const node = opener();
        if (node && active !== node) node.focus({ preventScroll: true });
        if (node) last = node;
        if (performance.now() < until) requestAnimationFrame(attempt);
      };
      attempt();
    }
    function outside(event) { if (!editor.contains(event.target)) void finish(); }
    document.addEventListener("pointerdown", outside, true);
    editor.addEventListener("keydown", event => {
      if (event.isComposing || !["Enter", "Escape"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      void finish(event.key === "Escape", true);
    });
    const blur = () => { void finish(); };
    input.addEventListener("blur", blur);
    input.focus(); input.select();
    return { finish };
  }
  function numberBounds(target, box, quantity) {
    target.dataset.numberBounds = JSON.stringify({
      x: (quantity.x - box.x) / box.width, y: (quantity.y - box.y) / box.height,
      width: quantity.width / box.width, height: quantity.height / box.height,
    });
  }
  function layoutGifts(gifts, legacyStars = false) {
    const legacy = gifts.find(gift => gift.id === "hare-hidden-step");
    const regular = gifts.filter(gift => gift.id !== "hare-hidden-step");
    const positions = regular.map((gift, index) => ({
      id: gift.id, x: (legacy || legacyStars ? 235 : 42) + index * 72, y: legacy || legacyStars ? 56 : 38, width: 60, height: 60,
    }));
    if (legacy) positions.unshift({
      id: legacy.id, x: -25 + (legacyStars ? 16 : 0), y: -57, width: 330, height: 330 * 1779 / 1879,
      target: { x: legacyStars ? 100 : 52, y: 30, width: legacyStars ? 128 : 160, height: 140 },
    });
    return positions;
  }
  async function decodeImage(image, description, figure) {
    image.loading = "eager";
    // Even cached low-priority images can queue behind pending refresh requests.
    image.fetchPriority = "high";
    const source = image.getAttribute("src");
    const location = source?.startsWith("data:") ? "embedded artwork" : source;
    try {
      await decodePreparedImage(image, figure);
    } catch (error) {
      console.warn(`Image could not be decoded; retrying ${location} once.`, error);
      await new Promise(resolve => setTimeout(resolve, 150));
      image.src = source;
      try {
        await decodePreparedImage(image, figure);
      } catch (retryError) {
        throw new Error(`Could not load ${description} from ${location}.`, { cause: retryError });
      }
    }
    return image;
  }
  function trim(image) {
    const tile = document.createElement("canvas");
    tile.width = image.naturalWidth; tile.height = image.naturalHeight;
    const ctx = tile.getContext("2d"); ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, tile.width, tile.height).data;
    let l=tile.width, t=tile.height, r=-1, b=-1;
    for (let y=0;y<tile.height;y++) for (let x=0;x<tile.width;x++) if (pixels[4*(y*tile.width+x)+3]) {
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    if (r<l) throw new Error("Empty Badger Beyond illustration.");
    tile.width=r-l+1; tile.height=b-t+1; ctx.drawImage(image,-l,-t); return tile;
  }
  function badgerTiles(icon, frames) {
    const size = frames.height;
    const fit = size * (512 / 768) / Math.max(icon.naturalWidth, icon.naturalHeight);
    const width = icon.naturalWidth * fit, height = icon.naturalHeight * fit;
    return Object.fromEntries(["ready", "active", "used"].map((state, index) => {
      const tile = document.createElement("canvas"); tile.width = tile.height = size;
      const paint = tile.getContext("2d");
      paint.drawImage(frames, index * size, 0, size, size, 0, 0, size, size);
      if (state === "used") paint.filter = "brightness(52%)";
      const draw = () => paint.drawImage(icon, (size - width) / 2, (size - height) / 2, width, height);
      if (state === "active") {
        paint.save(); paint.filter = "blur(2px)"; paint.globalAlpha = .4; draw(); paint.restore();
      }
      draw();
      return [state, tile];
    }));
  }
  async function framedIcon(icon) {
    if (!icon.complete || !icon.naturalWidth || !icon.naturalHeight) {
      throw new Error("Gift artwork must be decoded before its board tile is prepared.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 768;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The Gift tile canvas is unavailable.");
    // Match the existing Kindled Hare Gift frame without altering its artwork.
    context.beginPath();
    context.roundRect(28, 28, 712, 712, 72);
    context.fillStyle = "#071123"; context.fill();
    context.strokeStyle = "#60bfff"; context.lineWidth = 2; context.stroke();
    const scale = 512 / Math.max(icon.naturalWidth, icon.naturalHeight);
    const width = icon.naturalWidth * scale, height = icon.naturalHeight * scale;
    context.imageSmoothingQuality = "high";
    context.drawImage(icon, (768 - width) / 2, (768 - height) / 2, width, height);
    const image = new Image();
    image.alt = "";
    image.src = canvas.toDataURL("image/png");
    await decodePreparedImage(image);
    return image;
  }
  async function legacyStateIcon(icon, state, pupil) {
    if (!["active", "used"].includes(state) || !icon.complete || !icon.naturalWidth) {
      throw new Error("A prepared Legacy icon and Shining or Faded state are required.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = icon.naturalWidth; canvas.height = icon.naturalHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The Legacy artwork canvas is unavailable.");
    if (state === "active") {
      const x = canvas.width / 2, y = canvas.height / 2;
      const glow = context.createRadialGradient(x, y, 0, x, y, Math.min(x, y));
      glow.addColorStop(0, "rgba(206, 166, 255, 0.65)");
      glow.addColorStop(0.7, "rgba(166, 112, 235, 0.5)");
      glow.addColorStop(1, "rgba(166, 112, 235, 0)");
      context.save();
      if (pupil) {
        const outside = new Path2D(pupil);
        outside.rect(0, 0, canvas.width, canvas.height);
        context.clip(outside, "evenodd");
      }
      context.fillStyle = glow; context.fillRect(0, 0, canvas.width, canvas.height);
      context.restore();
      context.filter = "brightness(1.25)";
    } else {
      context.filter = "brightness(0.6)";
      context.globalAlpha = 0.7;
    }
    context.drawImage(icon, 0, 0);
    const image = new Image();
    image.alt = ""; image.src = canvas.toDataURL("image/png");
    await decodePreparedImage(image);
    return image;
  }
  let owlEyes;
  async function eyeImage(canvas) {
    const image = new Image(); image.alt = ""; image.src = canvas.toDataURL("image/png");
    await decodePreparedImage(image);
    return image;
  }
  function prepareOwlLegacyEyes(icon) {
    if (owlEyes) return owlEyes;
    const work = makeOwlEyes(icon, Object.keys(root.CosmicOwlBoard.GAZES), gaze => `/assets/gaze/${gaze}.png`);
    owlEyes = work;
    void work.catch(() => { if (owlEyes === work) owlEyes = null; });
    return work;
  }
  async function makeOwlEyes(icon, gazes, source) {
      const canvas = document.createElement("canvas");
      canvas.width = 128; canvas.height = 114;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(icon, 0, 0, 128, 114);
      // Registered pupil of the stock 128 x 114 eye; leave the violet eyelid intact.
      const pupil = new Path2D("M55 30 Q64 26 82 36 L94 43 Q101 61 85 78 Q66 94 47 79 Q32 63 39 43 Z");
      ctx.save(); ctx.clip(pupil); ctx.clearRect(0, 0, 128, 114); ctx.restore();
      const frames = eyeImage(canvas).then(async ready => {
        const [active, used] = await Promise.all(["active", "used"].map(state => legacyStateIcon(ready, state, pupil)));
        return { ready, active, used };
      });
      const entries = await Promise.all(gazes.map(async gaze => {
        const glyph = new Image(); glyph.src = source(gaze);
        const [layers] = await Promise.all([frames, decodeImage(glyph, `Owl Legacy Gaze: ${gaze}`)]);
        const variants = await Promise.all(Object.entries(layers).map(async ([state, frame]) => {
          const result = document.createElement("canvas");
          result.width = 128; result.height = 114;
          const paint = result.getContext("2d");
          paint.drawImage(frame, 0, 0);
          paint.drawImage(glyph, 37, 28, 59, 59);
          return [state, await eyeImage(result)];
        }));
        return [gaze, Object.fromEntries(variants)];
      }));
      return { none: await frames, ...Object.fromEntries(entries) };
  }
  function cycleMenuTab(event) {
    if (event.key !== "Tab" || event.defaultPrevented || event.isComposing
        || event.ctrlKey || event.altKey || event.metaKey) return;
    const controls = [...event.currentTarget.querySelectorAll("button, input, select, textarea, a[href], [tabindex]")]
      .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]")
        && el.getClientRects().length && getComputedStyle(el).visibility === "visible");
    const stops = controls.filter(el => {
      if (el.type !== "radio" || !el.name) return true;
      const group = controls.filter(other => other.type === "radio" && other.name === el.name);
      return el === (group.find(other => other.checked) || group[0]);
    });
    if (event.target !== (event.shiftKey ? stops[0] : stops.at(-1))) return;
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0]).focus();
  }
  function anchorMenu(popup, getTarget, avoid = null) {
    const keys = ["position", "left", "top", "right", "bottom", "maxWidth", "maxHeight", "overflowY"];
    let original = null, observedParent = null;
    function position() {
      const target = getTarget();
      if (popup.hidden || !target?.isConnected || !target.getClientRects().length) {
        if (original) { Object.assign(popup.style, original); original = null; }
        return;
      }
      if (!original) original = Object.fromEntries(keys.map(key => [key, popup.style[key]]));
      Object.assign(popup.style, { position: "absolute", right: "auto", bottom: "auto" });
      const parent = popup.offsetParent;
      if (!parent) return;
      if (observedParent !== parent) {
        if (observedParent) observer.unobserve(observedParent);
        observer.observe(parent); observedParent = parent;
      }
      const parentBox = parent.getBoundingClientRect();
      let targetBox = target.getBoundingClientRect();
      const scaleX = parentBox.width / parent.offsetWidth, scaleY = parentBox.height / parent.offsetHeight;
      const viewport = window.visualViewport;
      const gap = 8, edge = 8;
      const left = Math.max(parentBox.left, viewport?.offsetLeft || 0) + edge;
      const right = Math.min(parentBox.right, (viewport?.offsetLeft || 0)
        + (viewport?.width || window.innerWidth)) - edge;
      const chrome = document.querySelector(".app-chrome")?.getBoundingClientRect().bottom || 0;
      const top = Math.max(parentBox.top, chrome, viewport?.offsetTop || 0) + edge;
      const bottom = (viewport?.offsetTop || 0) + (viewport?.height || window.innerHeight) - edge;
      popup.style.maxWidth = `${Math.max(1, right - left) / scaleX}px`;
      popup.style.maxHeight = `${Math.max(1, bottom - top) / scaleY}px`;
      popup.style.overflowY = "auto";
      const box = popup.getBoundingClientRect();
      const area = avoid?.getBoundingClientRect();
      if (area && (area.right + gap + box.width <= right || area.left - gap - box.width >= left ||
          area.bottom + gap + box.height <= Math.min(parentBox.bottom, bottom) ||
          area.top - gap - box.height >= top)) {
        targetBox = area;
      }
      const after = right - targetBox.right - gap, before = targetBox.left - gap - left;
      let x = after >= box.width || after >= before ? targetBox.right + gap : targetBox.left - gap - box.width;
      x = Math.max(left, Math.min(x, right - box.width));
      let y = Math.max(top, Math.min(targetBox.top, bottom - box.height));
      if (x < targetBox.right && x + box.width > targetBox.left) {
        if (targetBox.bottom + gap + box.height <= bottom) y = targetBox.bottom + gap;
        else if (targetBox.top - gap - box.height >= top) y = targetBox.top - gap - box.height;
      }
      popup.style.left = `${(x - parentBox.left) / scaleX + parent.scrollLeft - parent.clientLeft}px`;
      popup.style.top = `${(y - parentBox.top) / scaleY + parent.scrollTop - parent.clientTop}px`;
    }
    const observer = new ResizeObserver(position);
    observer.observe(popup);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    window.visualViewport?.addEventListener("resize", position);
    window.visualViewport?.addEventListener("scroll", position);
    return position;
  }
  function attach(tooltips) {
    const board = document.querySelector("figure"), overlay = document.createElement("div");
    const trail = board.querySelector(".board-trail");
    overlay.className = "gift-controls";
    board.append(overlay);
    const popup = document.createElement("div");
    popup.className = "board-popover gift-popover";
    popup.hidden = true;
    overlay.append(popup);
    const counterEditor = document.createElement("div");
    counterEditor.className = "board-popover shelter-popover";
    counterEditor.hidden = true;
    const counterLabel = document.createElement("label");
    const counterCaption = document.createTextNode("Nights remaining");
    counterLabel.append(counterCaption);
    const counterInput = document.createElement("input");
    counterInput.id = "shelter-nights";
    counterInput.type = "text"; counterInput.inputMode = "numeric";
    counterInput.maxLength = 256; counterInput.required = true; counterInput.pattern = "[0-9]*[1-9][0-9]*";
    counterLabel.append(counterInput); counterEditor.append(counterLabel);
    const counterError = document.createElement("p");
    counterError.setAttribute("role", "status");
    const counterSave = document.createElement("button");
    counterSave.type = "button"; counterSave.textContent = "Apply";
    counterSave.id = "hare-duration-correct";
    const counterCancel = document.createElement("button");
    counterCancel.type = "button"; counterCancel.textContent = "Cancel";
    counterCancel.addEventListener("click", closeCounter);
    counterEditor.append(counterError, counterSave, counterCancel); overlay.append(counterEditor);
    let gifts = [], steadyStrides = [], steadyReward = { status: "eligible", actionId: null, stars: 0 }, disabled = true;
    let legacyStarsEnabled = false;
    let counterGift = "burrows-shelter";
    let fromTracker = false;
    let countWarning = "";
    let game = null, counterDirty = false, popupGift = null;
    let hareTrail, trailEditor = null;
    let trailArtwork = null;
    const nightTrail = document.createElement("canvas");
    nightTrail.className = "board-hare-trail";
    nightTrail.setAttribute("role", "img");
    const images = [], targets = [], listeners = new Set(), assets = new Map();
    const menuTarget = () => popupGift
      ? targets.find(target => target.dataset.giftId === popupGift) : add;
    const positionMenu = anchorMenu(popup, menuTarget);
    popup.addEventListener("keydown", cycleMenuTab);
    function dismissMenu() {
      popup.hidden = true;
      add.setAttribute("aria-expanded", "false");
      positionMenu();
      const target = menuTarget();
      (target?.isConnected && !target.disabled ? target : add).focus({ preventScroll: true });
    }
    const counterAnchor = () => targets.find(target => target.dataset.giftId === counterGift);
    const positionCounter = anchorMenu(counterEditor, counterAnchor);
    function closeCounter() {
      const restore = !counterEditor.hidden &&
        (counterEditor.contains(document.activeElement) || document.activeElement === document.body);
      counterDirty = false;
      counterEditor.hidden = true;
      if (!restore) return;
      const tracker = fromTracker && targets.find(target => target.dataset.durationGift === counterGift);
      (tracker || counterAnchor() || add).focus({ preventScroll: true });
    }
    function place(element, position) {
      element.style.left = `${position.x / 1408 * 100}%`;
      element.style.top = `${position.y / 768 * 100}%`;
      element.style.width = `${position.width / 1408 * 100}%`;
      element.style.height = `${position.height / 768 * 100}%`;
    }
    function pointerGift(event, fallback) {
      if (!event.detail) return fallback;
      const bounds = board.getBoundingClientRect();
      const x = (event.clientX - bounds.left) * 1408 / bounds.width;
      const y = (event.clientY - bounds.top) * 768 / bounds.height;
      const distance = position => {
        const hit = position.target || position;
        return Math.hypot(hit.x + hit.width / 2 - x, hit.y + hit.height / 2 - y);
      };
      // As with path nodes, nearest artwork owns overlapping minimum-size touch targets.
      return layoutGifts(gifts, legacyStarsEnabled).reduce((best, position) =>
        distance(position) < distance(best) ? position : best).id;
    }
    function changed() { render(); for (const listener of listeners) listener(); }
    function updateCounter() {
      trailEditor?.refresh();
      counterInput.disabled = counterSave.disabled = disabled || !game?.canCorrectDuration?.(counterGift);
      const gift = gifts.find(item => item.id === popupGift);
      for (const button of popup.querySelectorAll("[data-gift-status]")) {
        const status = button.dataset.giftStatus;
        button.disabled = disabled
          || popupGift !== "hare-hidden-step" && !game?.canCorrectGiftStatus?.(popupGift);
        button.setAttribute("aria-pressed", String(gift?.state === status));
      }
      for (const button of popup.querySelectorAll("[data-effect-control]")) {
        button.disabled = disabled || gift?.state !== "active";
      }
      updateNightInputs();
    }
    function action(label, callback) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", event => {
        event.stopPropagation();
        if (disabled) return;
        counterEditor.hidden = true;
        callback();
      });
      popup.append(button);
      return button;
    }
    function nightSummary() {
      const successes = steadyStrides.filter(night => night.success).length;
      const left = steadyRemaining();
      return `${successes}/3 successes \u00b7 ${left} ${left === 1n ? "night" : "nights"} left`;
    }
    function steadyRemaining() {
      const gift = gifts.find(item => item.id === "steady-strides");
      return BigInt(gift?.remaining ?? Math.max(0, 5 - steadyStrides.length));
    }
    function updateNightInputs() {
      const summary = popup.querySelector(".steady-summary");
      if (summary) summary.textContent = nightSummary();
      const reward = popup.querySelector(".steady-reward");
      if (reward) reward.textContent = steadyReward.status === "awarded" ? `+${steadyReward.stars} bonus Stars${steadyReward.currency === "legacy" ? " (holding limit applied)" : ""}`
        : steadyReward.status === "closed" ? "Complete; no payout recorded." : `3 successes: +2 Stars${legacyStarsEnabled ? " (holding limit applies)" : ""}`;
      for (const input of popup.querySelectorAll("select[data-night]")) {
        const index = Number(input.dataset.night);
        const night = steadyStrides[index];
        input.value = night ? night.success ? "success" : "miss" : "";
        input.disabled = disabled || gifts.find(gift => gift.id === "steady-strides")?.state !== "active"
          || index > steadyStrides.length || index === steadyStrides.length && steadyRemaining() === 0n;
        input.options[0].disabled = index < steadyStrides.length - 1;
      }
    }
    function editNights() {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "steady-editor";
      const legend = document.createElement("legend");
      legend.textContent = "Challenge nights";
      fieldset.append(legend);
      const summary = document.createElement("p");
      summary.className = "steady-summary";
      summary.style.fontSize = "13px";
      summary.style.margin = "6px 0";
      summary.setAttribute("role", "status");
      fieldset.append(summary);
      const reward = document.createElement("p"); reward.className = "steady-reward";
      fieldset.append(reward);
      for (let index = 0; index < Math.max(5, steadyStrides.length + 1); index++) {
        const label = document.createElement("label");
        label.append(document.createTextNode(`Night ${index + 1}`));
        const input = document.createElement("select");
        input.dataset.night = String(index);
        for (const [value, text] of [["", "Not recorded"], ["success", "Success"], ["miss", "Miss"]]) {
          const option = document.createElement("option");
          option.value = value; option.textContent = text; input.append(option);
        }
        input.addEventListener("change", () => {
          if (disabled || gifts.find(gift => gift.id === "steady-strides")?.state !== "active") return;
          if (!input.value) steadyStrides.pop();
          else steadyStrides[index] = { success: input.value === "success", actionId: steadyStrides[index]?.actionId ?? null };
          if (steadyReward.status === "eligible" && steadyStrides.filter(night => night.success).length >= 3) {
            steadyReward = { status: "closed", actionId: null, stars: 0 };
          }
          changed(); updateNightInputs();
        });
        label.append(input); fieldset.append(label);
      }
      popup.append(fieldset);
      const reset = action("New challenge", () => {
        if (gifts.find(gift => gift.id === "steady-strides")?.state !== "active") return;
        steadyStrides = [];
        steadyReward = { status: "eligible", actionId: null, stars: 0 };
        const gift = gifts.find(item => item.id === "steady-strides");
        if (gift) gift.remaining = "5";
        changed(); updateNightInputs();
      });
      reset.dataset.effectControl = "";
      updateNightInputs();
    }
    function open(id) {
      if (disabled) return;
      popupGift = id;
      trailEditor = null;
      counterEditor.hidden = true;
      popup.replaceChildren();
      popup.classList.toggle("gift-manager", !id);
      popup.hidden = false;
      add.setAttribute("aria-expanded", String(!id));
      const heading = document.createElement("strong");
      heading.textContent = id ? NAMES[id] : "Guardian Gifts";
      popup.append(heading);
      if (id) {
        const gift = gifts.find(g => g.id === id);
        headingArt(heading, assets.get(assetSource(id, gift.state)));
        stateChoices(action, gift, state => {
          const current = gifts.find(g => g.id === id);
          if (!current || current.state === state) return;
          if (id === "hare-hidden-step") {
            changeState(current, state); changed();
            popup.hidden = true;
          } else void game?.correctGiftStatus(id, state);
        });
        if (id === "hare-hidden-step" && gift.state === "ready") {
          trailEditor = root.CosmicHareTrail.createWindowEditor({
            read: () => hareTrail, disabled: () => disabled,
            change: changeHareWindow,
          });
          popup.append(trailEditor.element);
        }
        const correctionStart = popup.childNodes.length;
        if (id === "steady-strides") editNights();
        if (NIGHT_LABELS[id]) {
          const timer = action("Nights remaining", () => {
            const current = gifts.find(g => g.id === id);
            if (current) openCounter(current);
          });
          timer.dataset.effectControl = "";
          timer.dataset.correction = "duration";
        }
        const corrections = [...popup.childNodes].slice(correctionStart);
        if (corrections.length) moreCorrections(popup, corrections);
      } else {
        for (const [giftId, name] of Object.entries(NAMES)) {
          const label = document.createElement("label");
          const input = document.createElement("input");
          input.type = "checkbox"; input.value = giftId;
          input.checked = gifts.some(g => g.id === giftId);
          input.addEventListener("change", () => {
            if (disabled) return;
            if (!input.checked) gifts = gifts.filter(g => g.id !== giftId);
            else if (!gifts.some(g => g.id === giftId)) {
              gifts.push({ id: giftId, state: "ready", ...(NIGHT_LABELS[giftId] ? { remaining: "0" } : {}) });
            }
            changed();
          });
          label.append(input, document.createTextNode(name));
          popup.append(label);
        }
      }
      const done = action("Done", dismissMenu);
      updateCounter();
      positionMenu();
      (id ? statusEntry(popup, done) : popup.querySelector("input:enabled") ?? done).focus();
    }
    function changeHareMarking(index, marking) {
      if (!hareTrail || !Number.isInteger(index) || index < 0 || index > 6
          || !root.CosmicHareTrail.STATES.includes(marking)) {
        throw new Error("Choose one of the seven existing Hare night markings.");
      }
      hareTrail.markings[index] = marking;
      changed(); trailEditor?.refresh();
    }
    function startHareMonth() {
      hareTrail = root.CosmicHareTrail.emptyProgress();
      changed(); trailEditor?.refresh();
    }
    function changeHareWindow(window) {
      hareTrail = root.CosmicBoardState.normalizeHareTrail({
        ...(hareTrail ?? root.CosmicHareTrail.emptyProgress()), window,
      });
      changed(); trailEditor?.refresh();
    }
    const add = document.createElement("button");
    add.type = "button";
    add.className = "gift-add";
    add.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18M8 3v6M16 9v6M10 15v6"/></svg>';
    add.setAttribute("aria-label", "Manage Guardian Gifts");
    add.setAttribute("aria-expanded", "false");
    add.title = "Manage Guardian Gifts";
    add.addEventListener("click", event => { event.stopPropagation(); open(null); });
    overlay.append(add);
    function render() {
      for (const image of images.splice(0)) image.remove();
      for (const button of targets.splice(0)) button.remove();
      countWarning = gifts.map(nightError).filter(Boolean).join(" ");
      counterInput.setAttribute("aria-invalid", String(!!countWarning));
      const hasLegacy = legacyStarsEnabled || gifts.some(gift => gift.id === "hare-hidden-step");
      const regularCount = gifts.filter(gift => gift.id !== "hare-hidden-step").length;
      const giftY = hasLegacy ? 56 : 38;
      const giftX = hasLegacy ? 235 : 42;
      trail.hidden = !gifts.some(gift => gift.id === "trail-of-the-hare" && gift.state === "active");
      layoutGifts(gifts, legacyStarsEnabled).forEach(position => {
        const gift = gifts.find(gift => gift.id === position.id);
        if (gift.id === "hare-hidden-step" && trailArtwork
            && root.CosmicHareTrail.visible(hareTrail, legacyTrackerVisible(gift.state))) {
          root.CosmicHareTrail.compose(nightTrail, trailArtwork, hareTrail.markings);
          place(nightTrail, root.CosmicHareTrail.placement({
            x: position.x + position.width * 524 / 1879,
            y: position.y + position.width * 537 / 1879,
            width: position.width * 821 / 1879,
          }));
          nightTrail.setAttribute("aria-label", root.CosmicHareTrail.description(hareTrail));
          board.insertBefore(nightTrail, document.querySelector(".board-text"));
          images.push(nightTrail);
        }
        const src = assetSource(gift.id, gift.state);
        const image = assets.get(src);
        if (!image) return;
        image.className = gift.id === "hare-hidden-step" ? "board-gift-image board-legacy-image" : "board-gift-image";
        image.style.opacity = gift.state === "used" && gift.id !== "hare-hidden-step" ? "0.84" : "1";
        image.alt = `${NAMES[gift.id]}: ${STATES[gift.state]}`;
        image.setAttribute("aria-label", image.alt);
        place(image, position);
        board.insertBefore(image, document.querySelector(".board-text"));
        images.push(image);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "gift-target";
        button.dataset.giftId = gift.id;
        const hit = position.target || position;
        place(button, hit);
        button.style.left = `${(hit.x + hit.width / 2) / 1408 * 100}%`;
        button.style.top = `${(hit.y + hit.height / 2) / 768 * 100}%`;
        button.style.transform = "translate(-50%, -50%)";
        button.setAttribute("aria-label", `Edit ${image.alt}`);
        button.disabled = disabled;
        button.addEventListener("click", event => { event.stopPropagation(); open(pointerGift(event, gift.id)); });
        tooltips?.bindCard(button, gift.id);
        overlay.append(button);
        targets.push(button);
        if (NIGHT_LABELS[gift.id] && gift.id !== "steady-strides" && gift.state === "active") {
          const count = document.createElement("canvas");
          count.width = 136; count.height = 56;
          count.className = `board-shelter-count${gift.id === "bounding-light" ? " board-bounding-count" : gift.id === "stardust-wake" ? " board-wake-count" : ""}`;
          place(count, nightTrackerBounds(position, count));
          count.style.transform = "none";
          const countCenter = position.y + position.height * 81 / 84;
          const countHeight = position.height * 40 / 84;
          const context = count.getContext("2d");
          context.scale(2, 2); context.translate(4, 4);
          if (!nightError(gift)) drawNightIcons(context, gift);
          count.setAttribute("role", "img");
          count.setAttribute("aria-label", `${NIGHT_LABELS[gift.id]}: ${gift.remaining ?? "not set"}`);
          board.insertBefore(count, document.querySelector(".board-text")); images.push(count);
          const countTarget = document.createElement("button");
          countTarget.type = "button"; countTarget.className = "shelter-count-target";
          countTarget.dataset.durationGift = gift.id;
          countTarget.style.left = `${(position.x + position.width / 2) / 1408 * 100}%`;
          countTarget.style.top = `${(countCenter - countHeight / 2) / 768 * 100}%`;
          countTarget.style.width = image.style.width;
          countTarget.style.height = `${countHeight / 768 * 100}%`;
          countTarget.style.transform = "translateX(-50%)";
          countTarget.setAttribute("aria-label", gift.id === "burrows-shelter" ? "Edit protected nights remaining" : `Edit ${NIGHT_LABELS[gift.id]}`);
          countTarget.disabled = disabled;
          countTarget.addEventListener("click", event => {
            event.stopPropagation();
            const selected = pointerGift(event, gift.id);
            if (selected !== gift.id) { open(selected); return; }
            openCounter(gift, true);
          });
          overlay.append(countTarget); targets.push(countTarget);
        }
        if (gift.id === "steady-strides" && gift.state === "active") {
          const count = document.createElement("canvas");
          count.width = 136; count.height = 96;
          count.className = "board-steady-count";
          place(count, nightTrackerBounds(position, count));
          const context = count.getContext("2d");
          context.scale(2, 2);
          context.translate(4, 4);
          const firstNight = drawSteady(context, steadyStrides, steadyRemaining());
          const summary = nightSummary();
          const nights = Array.from({ length: 5 }, (_, i) =>
            `Night ${firstNight + i + 1}: ${steadyStrides[firstNight + i] ? steadyStrides[firstNight + i].success ? "success" : "miss" : "not recorded"}`).join(". ");
          count.setAttribute("role", "img");
          count.setAttribute("aria-label", `Steady Strides: ${summary}. ${nights}.`);
          button.setAttribute("aria-label", `Edit ${image.alt}. ${summary}. ${nights}.`);
          board.insertBefore(count, document.querySelector(".board-text")); images.push(count);
        }
      });
      add.style.left = `calc(${(giftX + regularCount * 72) / 1408 * 100}% + 8px)`;
      add.style.top = `${(giftY + 8) / 768 * 100}%`;
      counterEditor.style.top = `${(giftY + 110) / 768 * 100}%`;
      add.disabled = disabled;
      for (const input of popup.querySelectorAll("input[type=checkbox]")) input.checked = gifts.some(g => g.id === input.value);
      updateCounter();
      positionMenu();
    }
    document.addEventListener("pointerdown", event => {
      if (!overlay.contains(event.target)) {
        popup.hidden = true;
        add.setAttribute("aria-expanded", "false");
        if (!countWarning && !counterDirty) counterEditor.hidden = true;
      }
    });
    function openCounter(gift, tracker = false) {
      if (counterDirty) {
        popup.hidden = true; counterEditor.hidden = false;
        if (gift.id !== counterGift) counterError.textContent = "Apply or cancel the current correction before editing another Gift.";
        counterInput.focus(); return;
      }
      counterGift = gift.id;
      fromTracker = tracker;
      counterDirty = false;
      counterCaption.textContent = NIGHT_LABELS[gift.id];
      popup.hidden = true; counterEditor.hidden = false;
      counterInput.value = gift.remaining ?? (gift.id === "steady-strides" ? String(steadyRemaining()) : "");
      counterError.textContent = gift.state === "active" ? ""
        : "Remaining nights can only be corrected while active.";
      updateCounter(); positionCounter(); counterInput.focus();
    }
    counterInput.addEventListener("input", () => {
      counterDirty = true;
      counterError.textContent = counterInput.validity.valid ? ""
        : "Enter positive whole nights; zero is not accepted.";
    });
    counterSave.addEventListener("click", async () => {
      if (counterSave.disabled || !counterInput.reportValidity()) return;
      const gift = counterGift, remaining = counterInput.value;
      await game.correctDuration(gift, remaining);
      if (game.canCorrectDuration(gift) && game.duration(gift) === String(BigInt(remaining))) {
        closeCounter();
      }
    });
    counterEditor.addEventListener("keydown", event => {
      if (event.isComposing) return;
      if (event.key === "Enter" && event.target === counterInput) { event.preventDefault(); counterSave.click(); }
      if (event.key === "Escape") { event.preventDefault(); closeCounter(); }
    });
    counterEditor.addEventListener("focusout", event => {
      if (!counterEditor.contains(event.relatedTarget) && !countWarning && !counterDirty) counterEditor.hidden = true;
    });
    popup.addEventListener("keydown", event => {
      if (event.key === "Escape") dismissMenu();
    });
    popup.addEventListener("focusout", event => {
      if (event.target.disabled && event.relatedTarget === null) return;
      if (!popup.contains(event.relatedTarget)) { popup.hidden = true; add.setAttribute("aria-expanded", "false"); }
    });
    for (const id of Object.keys(NAMES)) void tooltips?.warmCard?.(id);
    const ready = Promise.all([...Object.keys(NAMES).flatMap(id => Object.keys(STATES).map(state => {
      const image = new Image();
      image.src = assetSource(id, state);
      return decodeImage(image, `${NAMES[id]} (${STATES[state]})`)
        .then(() => { assets.set(image.getAttribute("src"), image); });
    })), decodeImage(trail, "the Trail of the Hare cosmetic"),
    root.CosmicHareTrail.load(decodeImage).then(artwork => { trailArtwork = artwork; })]).then(render);
    render();
    return {
      ready,
      setGame(owner) { game = owner; game.onChange(updateCounter); updateCounter(); },
      getStates: () => gifts.map(g => ({ ...g })),
      getHareTrail: () => hareTrail === undefined ? undefined : root.CosmicBoardState.normalizeHareTrail(hareTrail),
      setHareTrail(value) {
        hareTrail = value === undefined ? undefined : root.CosmicBoardState.normalizeHareTrail(value);
        render(); trailEditor?.refresh();
      },
      changeHareMarking, startHareMonth, changeHareWindow,
      setStates(value) { gifts = value.map(g => ({ ...g })); render(); },
      setLegacyState(state) {
        changeState(gifts.find(gift => gift.id === "hare-hidden-step"), state);
        changed();
      },
      setLegacyStarsEnabled(value) {
        if (legacyStarsEnabled === value) return;
        legacyStarsEnabled = value;
        render(); updateNightInputs();
      },
      getSteadyStrides: () => steadyStrides.map(night => ({ ...night })),
      getSteadyReward: () => ({ ...steadyReward }),
      setSteadyReward(value) { steadyReward = { ...value }; updateNightInputs(); },
      setSteadyStrides(value = []) { steadyStrides = value.map(night => ({ ...night })); render(); updateNightInputs(); },
      setDisabled(value) {
        disabled = value;
        updateCounter();
        for (const target of targets) target.disabled = disabled;
        add.disabled = disabled;
        for (const input of popup.querySelectorAll("input")) input.disabled = disabled;
        updateCounter();
      },
      onEdit(listener) { listeners.add(listener); },
      error: () => countWarning,
      isEditing: () => !popup.hidden || !counterEditor.hidden,
      finishEditing() { popup.hidden = true; add.setAttribute("aria-expanded", "false"); if (!countWarning && !counterDirty) counterEditor.hidden = true; },
    };
  }
  function legacyTrackerVisible(state) {
    return state === "ready";
  }
  function moonPath(context, x, y) {
    const radius = 9, cut = 6.75, offset = 5.625, direction = -Math.PI / 4;
    const angle = Math.acos((radius * radius + 2 * offset * offset - cut * cut)
      / (2 * radius * Math.hypot(offset, offset)));
    const start = direction + angle, end = direction - angle;
    context.arc(x, y, radius, start, end);
    context.arc(x + offset, y - offset, cut,
      Math.atan2(radius * Math.sin(end) + offset, radius * Math.cos(end) - offset),
      Math.atan2(radius * Math.sin(start) + offset, radius * Math.cos(start) - offset), true);
    context.closePath();
  }
  const NIGHT_TRACK_WIDTH = 68;
  function nightTrackerBounds(slot, canvas, rim = 28) {
    const width = slot.width * 1.25, scale = width / canvas.width;
    return { x: slot.x + (slot.width - width) / 2,
      y: slot.y + slot.height * 740 / 768 - rim * scale,
      width, height: canvas.height * scale };
  }
  function drawNightMarker(context, x, y, night) {
    context.beginPath(); moonPath(context, x, y);
    context.lineWidth = 2.25;
    if (night?.success) {
      context.fillStyle = "#95dcf2";
      context.shadowColor = "rgba(149, 220, 242, 0.5)";
      context.shadowBlur = 4;
      context.fill();
      context.shadowBlur = 0;
      context.strokeStyle = "#95dcf2";
      context.stroke();
    } else if (night) {
      context.fillStyle = "#666666";
      context.fill();
      context.strokeStyle = "#666666";
      context.stroke();
    } else {
      context.strokeStyle = "#95dcf2";
      context.stroke();
    }
  }
  function drawAwakenProgress(canvas, progress, icons = {}) {
    if (progress.kinds || progress.target) {
      drawImprintProgress(canvas, progress, icons);
      return "owl-imprint";
    }
    const required = progress.required;
    const shown = progress.markings?.length ?? Math.min(required, 5);
    const rows = Math.ceil(shown / 3);
    canvas.width = NIGHT_TRACK_WIDTH * 2;
    canvas.height = (rows * 20 + 8 + (required > shown ? 24 : 0)) * 2;
    const context = canvas.getContext("2d");
    context.scale(2, 2);
    context.translate(4, 4);
    for (let index = 0; index < shown; index++) {
      const row = Math.floor(index / 3), rowSize = Math.min(3, shown - row * 3);
      const x = (3 - rowSize) * 10 + 10 + index % 3 * 20;
      drawNightMarker(context, x, 10 + row * 20,
        progress.markings
          ? progress.markings[index] === "empty" ? null : { success: progress.markings[index] === "success" }
          : index < progress.completed
            ? { success: true } : null);
    }
    if (required > shown) {
      context.font = 'bold 16px "DM Sans", sans-serif';
      context.textAlign = "center"; context.textBaseline = "middle";
      context.fillStyle = "#95dcf2";
      context.fillText(`${progress.completed}/${progress.required}`, 30, rows * 20 + 12, 60);
    }
  }
  function drawTrackerSprite(context, atlas, name, x, y, size = 40) {
    const source = root.CosmicOwlGiftArt.sprites[name];
    if (!source || !atlas) throw new Error(`Owl tracker artwork is unavailable: ${name}`);
    context.imageSmoothingQuality = "high";
    context.drawImage(atlas, ...source, x, y, size, size);
  }
  function drawNightCollection(nights, x, y, paint) {
    nights.forEach((night, index) => {
      const row = Math.floor(index / 3), rowSize = Math.min(3, nights.length - row * 3);
      paint(night, x + index % 3 * 38 + (3 - rowSize) * 19 - 20, y + row * 38 - 20);
    });
  }
  function drawPredictionTrack(remaining, rim, paint, target, extra) {
    remaining = BigInt(remaining);
    const passed = remaining > 3n ? 0 : 3 - Number(remaining);
    for (let index = 0; index < 3; index++)
      paint(index < passed ? "moon" : "moon-empty", 22 + index * 42, rim - 24, 48);
    target(64, rim + 18, 48);
    if (remaining > 3n) extra(remaining - 3n, 144, rim + 42);
  }
  const GROWL_PANEL_CENTER = 52;
  function imprintTrackerBounds(slot, canvas, progress) {
    const scale = slot.width / 128;
    return { x: slot.x - 24 * scale,
      y: progress?.target ? slot.y - GROWL_PANEL_CENTER * scale
        : slot.y + slot.height * 740 / 768 - 24 * scale,
      width: canvas.width / 4 * scale, height: canvas.height / 4 * scale };
  }
  function drawImprintProgress(canvas, progress, icons) {
    const nights = Math.min(progress.required, 6);
    canvas.width = 176 * 4;
    canvas.height = (progress.target ? 204 : nights > 3 ? 90 : 48) * 4;
    const context = canvas.getContext("2d");
    context.scale(4, 4);
    const sprite = (name, x, y, size) => drawTrackerSprite(context, icons.atlas, name, x, y, size);
    const icon = (kind, x, y, size) => {
      const image = icons[kind];
      if (!image) throw new Error(`Imprint tracker artwork is unavailable: ${kind}`);
      const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
      const fit = size / Math.max(width, height);
      context.save();
      context.filter = "drop-shadow(4px 0 0 #071123) drop-shadow(-4px 0 0 #071123) "
        + "drop-shadow(0 4px 0 #071123) drop-shadow(0 -4px 0 #071123)";
      context.drawImage(image, x - width * fit / 2, y - height * fit / 2, width * fit, height * fit);
      context.restore();
    };
    if (progress.kinds) {
      drawNightCollection(Array.from({ length: nights }, (_, index) => index), 50, 24, (index, x, y) => {
        sprite(index < progress.completed ? "passed" : "future", x, y, 40);
        if (index < progress.completed) {
          context.beginPath(); context.arc(x + 20, y + 20, 16, 0, Math.PI * 2);
          context.fillStyle = "#95dcf2"; context.fill();
        }
        if (progress.kinds[index]) icon(progress.kinds[index], x + 20, y + 20, 30);
      });
      if (progress.required > nights) {
        context.font = "bold 15px system-ui"; context.fillStyle = "#95dcf2";
        context.textAlign = "center"; context.textBaseline = "middle";
        context.fillText(`${progress.completed}/${progress.required}`, 88, 82, 100);
      }
      return;
    }
    const stacked = progress.target.kind === "gift" && !progress.hiddenSubject;
    const panel = stacked ? { x: 36, y: 16, width: 104, height: 72 }
      : { x: 4, y: 26, width: 168, height: 52 };
    context.beginPath();
    context.roundRect(panel.x, panel.y, panel.width, panel.height, 9);
    context.fillStyle = "#101e30"; context.fill();
    context.strokeStyle = "#547887"; context.lineWidth = 1.5; context.stroke();
    if (stacked) {
      if (!icons.target) throw new Error("Growl's frozen Gift-state artwork is unavailable.");
      context.drawImage(icons.target, 70, 18, 36, 36);
    } else root.CosmicBadgerImprints.drawTracker(progress.target, context, icons,
      { x: 8, y: 30, width: 76, height: 44 });
    root.CosmicBadgerImprints.drawTracker({ kind: "dust", value: progress.gap }, context, icons,
      stacked ? { x: 40, y: 56, width: 96, height: 28 }
        : { x: 92, y: 30, width: 76, height: 44 });
    context.translate(0, GROWL_PANEL_CENTER + 128 * 740 / 768 - 24);
    drawPredictionTrack(progress.remaining, 24, (name, x, y, size) => {
      context.save();
      context.translate(x + size / 2, y + size / 2);
      // Match the ordinary three-night tracker after both board transforms.
      context.scale(128 * 1.25 / NIGHT_TRACK_WIDTH, 128 * 1.25 / NIGHT_TRACK_WIDTH);
      drawNightMarker(context, 0, 0, name === "moon" ? { success: true } : null);
      context.restore();
    }, () => {
    }, value => {
      context.font = "bold 15px system-ui"; context.fillStyle = "#95dcf2";
      context.textAlign = "center"; context.textBaseline = "middle";
      context.fillText(`+${value}`, 166, 24, 20);
    });
  }
  function drawOwlPower(context, level, x, y, width) {
    if (!level) return;
    context.save();
    context.translate(x, y); context.scale(width / 128, width / 128);
    const positions = [[-58,-8],[-46,-3],[-34,0],[-22,2],[22,2],[34,0],[46,-3],[58,-8]];
    for (const [index, [dx, dy]] of positions.entries()) {
      context.beginPath(); context.moveTo(dx, dy - 5);
      context.quadraticCurveTo(dx + 2.8, dy - 1.5, dx + 3.8, dy);
      context.quadraticCurveTo(dx + 1.5, dy + 1.5, dx, dy + 5);
      context.quadraticCurveTo(dx - 1.5, dy + 1.5, dx - 3.8, dy);
      context.quadraticCurveTo(dx - 2.8, dy - 1.5, dx, dy - 5);
      context.closePath(); context.lineWidth = 1.25;
      context.strokeStyle = index < level ? "#f0d9ff" : "#b09bc5";
      context.fillStyle = index < level ? "#d9b3f6" : "#171d36";
      context.fill(); context.stroke();
    }
    context.font = "bold 38px Georgia"; context.textAlign = "center"; context.textBaseline = "alphabetic";
    const metrics = context.measureText(String(level));
    const baseline = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    context.lineWidth = 3; context.strokeStyle = "rgba(6,12,30,.9)";
    context.strokeText(String(level), 1, baseline + 2);
    context.fillStyle = "#e9dafb"; context.fillText(String(level), 0, baseline);
    context.restore();
  }
  function owlPowerControls(container, game) {
    const element = document.createElement("div");
    let expected = game.owlPower(), edited = false;
    function field(label, action) {
      const row = document.createElement("div"), caption = document.createElement("label");
      const input = document.createElement("input"), button = document.createElement("button");
      input.type = "number"; input.min = "0"; input.max = "8"; input.step = "1"; input.required = true;
      input.dataset.owlPower = action; input.addEventListener("input", () => { edited = true; });
      caption.append(document.createTextNode(label), input);
      row.className = "menu-correction";
      button.type = "button"; button.textContent = action === "level" ? "Correct power" : "Spend power";
      button.dataset.owlPowerAction = action;
      button.addEventListener("click", async () => {
        if (!input.reportValidity()) return;
        const result = await (action === "level"
          ? game.correctOwlPower(Number(input.value), expected)
          : game.setOwlBoost(Number(input.value), expected));
        if (result?.receipt) { edited = false; update(); }
      });
      row.append(caption, button); element.append(row);
      return { input, button };
    }
    const balance = document.createElement("strong"); element.append(balance);
    const boost = field("Extra Gaze steps next Night", "boost");
    const note = document.createElement("p"); note.className = "menu-meta"; element.append(note);
    const level = field("Manual correction (free)", "level");
    function update() {
      const state = game.owlPower();
      const ready = !!state && game.canCorrectOwlPower();
      for (const control of [level, boost]) control.input.disabled = control.button.disabled = !ready;
      if (!state) {
        balance.textContent = note.textContent = "";
        return;
      }
      if (!edited) {
        expected = state; level.input.value = String(state.level); boost.input.value = String(state.pending);
      }
      level.input.max = "8";
      boost.input.max = String(Math.min(8, state.level + state.pending));
      const steps = boost.input.valueAsNumber;
      boost.button.disabled ||= steps === state.pending || (steps !== 0 &&
        (!game.currentGaze() || game.currentGaze() === "none"));
      boost.button.textContent = state.pending ? (steps === 0 ? "Cancel boost" : "Change boost") : "Spend power";
      balance.textContent = `${state.level} power available · ${state.pending} extra ${state.pending === 1 ? "step" : "steps"} reserved`;
      note.textContent = state.pending ? "Set 0 to refund, up to 8 power. Changes refund first."
        : game.currentGaze() === "none" ? "Choose the first Gaze before spending." : "1 power per extra step, spent now.";
    }
    boost.input.addEventListener("input", update);
    container.append(element); update();
    return { update };
  }
  function drawOwlLegacyProgress(counter, clarity, amount) {
    const context = counter.getContext("2d");
    context.clearRect(0, 0, counter.width, counter.height);
    context.shadowBlur = 0;
    context.font = 'bold 48px "DM Sans", sans-serif';
    context.textBaseline = "alphabetic";
    const metrics = context.measureText(amount);
    const left = (counter.width - 48 - 8 - metrics.width) / 2;
    if (clarity) context.drawImage(clarity, left, 8, 48, 48);
    context.fillStyle = "#edcbe0";
    context.shadowColor = "#1c1436"; context.shadowBlur = 8;
    context.fillText(amount, left + 56,
      counter.height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2);
  }
  function libraryPainter(source) {
    const assets = new Map();
    function load(path) {
      if (!assets.has(path)) {
        const image = new Image();
        image.src = source(path);
        const work = decodeImage(image, "Library icon");
        assets.set(path, work);
        work.catch(() => assets.delete(path));
      }
      return assets.get(path);
    }
    return async ({ id, guardian, type, state, tracker, art, power }) => {
      const images = Object.fromEntries(await Promise.all(Object.entries(art).map(async ([name, path]) =>
        [name, await load(path)])));
      let icon = images.icon;
      if (id === "owl-legacy") {
        const eyes = await makeOwlEyes(icon, images.pupil ? ["current"] : [], () => images.pupil.src);
        icon = eyes[images.pupil ? "current" : "none"][state];
      } else if (id === "badger-legacy" && state !== "ready") {
        icon = await legacyStateIcon(icon, state);
      } else if (images.frames) {
        icon = badgerTiles(icon, images.frames)[state];
      } else if (guardian === "Owl" && type === "Gift" && id !== "hoot-and-behold"
          && (state !== "active" || id === "a-little-swivel")) {
        icon = await framedIcon(icon);
      }
      if (guardian === "Owl" && type === "Gift" && state === "used") {
        icon = await legacyStateIcon(icon, state);
      }
      const slot = { x: 24, y: 52, width: 128, height: 128 };
      const cue = document.createElement("canvas");
      let bounds;
      if (tracker && guardian === "Hare") {
        cue.width = 136; cue.height = tracker.nights ? 96 : 56;
        const ctx = cue.getContext("2d");
        ctx.scale(2, 2); ctx.translate(4, 4);
        if (tracker.nights) drawSteady(ctx, tracker.nights, BigInt(tracker.remaining));
        else drawNightIcons(ctx, tracker);
        bounds = nightTrackerBounds(slot, cue);
      } else if (tracker && guardian === "Owl") {
        const painter = root.CosmicHootPreview.trackerPainter(() => images.atlas);
        cue.width = 176 * 4;
        if (id === "a-little-swivel") {
          cue.height = 202 * 4;
          const ctx = cue.getContext("2d");
          ctx.scale(4, 4);
          painter.sprite(ctx, tracker.reversed ? "direction-reversed" : "direction", 68, root.CosmicOwlGiftArt.rim - 12);
        } else painter.drawCues(cue, id, tracker);
        bounds = { x: 0, y: slot.y - 8, width: 176, height: cue.height / 4 };
      } else if (tracker && guardian === "Badger") {
        const icons = { atlas: images.atlas };
        for (const kind of new Set([...(tracker.kinds || []), tracker.target?.kind, "dust"])) {
          if (kind && images[kind]) icons[kind] = trim(images[kind]);
        }
        if (images.subject) icons.target = badgerTiles(images.subject, images.frames)[tracker.target.value];
        if (images.pupil) icons.target = root.CosmicBadgerImprints.gazeArtwork(images.pupil);
        const hiddenSubject = tracker.target?.kind === "gift" && !images.subject;
        const imprint = drawAwakenProgress(cue, { ...tracker, hiddenSubject }, icons);
        bounds = imprint ? imprintTrackerBounds(slot, cue, tracker) : nightTrackerBounds(slot, cue);
      }
      const tile = document.createElement("canvas");
      const top = tracker?.target ? 0 : slot.y;
      tile.width = 352;
      tile.height = 2 * Math.ceil(Math.max(id === "owl-legacy" ? 220 : 180, bounds ? bounds.y + bounds.height : 0) - top);
      const paint = tile.getContext("2d");
      paint.scale(2, 2); paint.translate(0, -top);
      paint.imageSmoothingQuality = "high";
      const fit = slot.width / Math.max(icon.width, icon.height);
      const w = icon.width * fit, h = icon.height * fit;
      if (state === "used" && type === "Gift" && guardian !== "Owl") paint.globalAlpha = .84;
      paint.drawImage(icon, 88 - w / 2, slot.y + (128 - h) / 2, w, h);
      paint.globalAlpha = 1;
      if (bounds) paint.drawImage(cue, bounds.x, bounds.y, bounds.width, bounds.height);
      if (id === "owl-legacy") drawOwlPower(paint, power, 88, 198, 132);
      const image = new Image();
      image.alt = power ? `${STATES[state]}, Gaze power ${power}` : STATES[state];
      image.dataset.state = state;
      image.dataset.tracked = String(!!bounds);
      image.src = tile.toDataURL();
      await decodePreparedImage(image);
      return image;
    };
  }
  root.CosmicBoardGifts = { trim, badgerTiles, libraryPainter, attach, assetSource, layoutGifts, decodeImage, decodePreparedImage, drawOwlLegacyProgress,
    drawOwlPower, owlPowerControls,
    legacyTrackerVisible, drawAwakenProgress, nightTrackerBounds, imprintTrackerBounds,
    drawTrackerSprite, drawNightCollection, drawPredictionTrack,
    framedIcon, legacyStateIcon, prepareOwlLegacyEyes, anchorMenu, cycleMenuTab,
    drawNightIcons, drawCycleDirection, nightError,
    changeState, stateChoices, statusEntry, visibilityChoice, headingArt, moreCorrections, inlineNumber, numberBounds, STATES, canFade, owlStatus };
})(globalThis);

(function (root) {
  "use strict";
  const registrations = [
    [{ x: 197, ground: 128, lift: 0 }],
    [{ x: 203, ground: 123, lift: 6 }, { x: 105, ground: 124, lift: 6 }],
    [{ x: 196.17, ground: 136.56, lift: 6 }, { x: 86.25, ground: 138.33, lift: 6 },
      { x: 211.39, ground: 83.46, lift: 6 }],
    [{ x: 196.17, ground: 136.56, lift: 6 }, { x: 86.25, ground: 138.33, lift: 6 },
      { x: 211.39, ground: 83.46, lift: 6 }, { x: 97.24, ground: 80.11, lift: 6 }],
  ];
  const landings = capacity => registrations[Math.min(capacity, 4) - 1] || [];
  const words = { ready: "Kindled", active: "Shining", used: "Faded" };
  const colors = { streak: "#ffd18a", star: "#f2ce8e", dust: "#b3eee3",
    clarity: "#f0d2f3", legacy: "#dbc7ff" };
  const GAZE_NAMES = { "stars-earned": "Stars earned", "stardust-earned": "Dust earned",
    "gifts-activated": "Gifts activated", "challenges-progressed": "Challenges progressed",
    "current-clarity": "Current Clarity reserve" };
  const valueName = record => record.kind === "gaze" ? GAZE_NAMES[record.value] ?? record.value
    : record.kind === "gift" ? words[record.value] ?? record.value : record.value;
  // The Gaze looks exactly as on the board; only a thin dark-brown edge keeps it legible on the roots.
  const GAZE_SIZE = 46, GAZE_EDGE = "#2a170c", GAZE_EDGE_WIDTH = 1.2, GAZE_EDGE_STEPS = 16;
  // A Den of one centres a larger Gaze on its empty inscription (78 wide, 536:398 outlined lettering).
  const GAZE_SOLO_SIZE = 62, GAZE_SOLO_CENTER = { dx: 13, dy: 2 - 78 * 398 / 536 / 2 };
  const GAZE_INSET = (GAZE_EDGE_WIDTH + .5) / GAZE_SIZE;
  function gazeArtwork(glyph, size = 128) {
    if (!glyph) return null;
    const make = () => Object.assign(globalThis.document.createElement("canvas"), { width: size, height: size });
    const at = size * GAZE_INSET, inner = size - 2 * at, edge = size * GAZE_EDGE_WIDTH / GAZE_SIZE;
    const silhouette = make(), shape = silhouette.getContext("2d");
    shape.drawImage(glyph, at, at, inner, inner);
    shape.globalCompositeOperation = "source-in"; shape.fillStyle = GAZE_EDGE; shape.fillRect(0, 0, size, size);
    const canvas = make(), paint = canvas.getContext("2d");
    for (let step = 0; step < GAZE_EDGE_STEPS; step++) {
      const turn = step / GAZE_EDGE_STEPS * Math.PI * 2;
      paint.drawImage(silhouette, Math.cos(turn) * edge, Math.sin(turn) * edge, size, size);
    }
    paint.drawImage(glyph, at, at, inner, inner);
    return canvas;
  }
  const escape = value => String(value).replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character]);

  function layout(record, index, context, assetInk, capacity = 4) {
    const landing = landings(capacity)[index];
    if (!record || !landing) return null;
    if (record.kind === "gaze") {
      const solo = capacity === 1, width = solo ? GAZE_SOLO_SIZE : GAZE_SIZE, height = width;
      const left = landing.x + (solo ? GAZE_SOLO_CENTER.dx : 0) - width / 2;
      const bottom = solo ? landing.ground + GAZE_SOLO_CENTER.dy + height / 2 : landing.ground + 4 - landing.lift;
      return { kind: "gaze", gift: false, eye: true, text: GAZE_NAMES[record.value] ?? record.value,
        width, left, bottom, top: bottom - height, icon: { x: left, y: bottom - height, width, height } };
    }
    const gift = record.kind === "gift", text = gift ? words[record.value] || record.value : record.value;
    const { x, ground, lift } = landing;
    let size = gift ? 24 : 36;
    const font = () => `${gift ? "italic " : ""}${size}px Georgia`;
    context.font = font();
    const widthLimit = gift ? 90 : 46;
    const advance = context.measureText(text).width;
    if (advance > widthLimit) {
      size *= widthLimit / advance;
      context.font = font();
    }
    const measured = context.measureText(text);
    const alpha = gift ? null : assetInk[record.kind];
    if (!gift && (!alpha || alpha.length !== 4)) throw new Error(`Missing ${record.kind} icon ink bounds.`);
    const iconSize = record.kind === "star" ? (capacity === 1 ? 44 : 36) / (alpha[3] - alpha[1]) : 34;
    const iconWidth = gift ? 0 : iconSize * (alpha[2] - alpha[0]);
    const textWidth = measured.actualBoundingBoxLeft + measured.actualBoundingBoxRight + 1;
    const width = textWidth + (gift ? 0 : iconWidth + 6);
    const left = x + (record.kind === "star" && capacity === 1 ? GAZE_SOLO_CENTER.dx : 0) - width / 2;
    const bottom = ground - (gift ? 12 : 2 + lift);
    const inset = record.kind === "star" ? (iconSize * (alpha[3] - alpha[1])
      - measured.actualBoundingBoxAscent - measured.actualBoundingBoxDescent - 1) / 2 : 0;
    const baseline = bottom - inset - measured.actualBoundingBoxDescent - .5;
    return { kind: record.kind, gift, text, font: font(), size, width, left, bottom, baseline,
      textX: left + (gift ? 0 : iconWidth + 6) + measured.actualBoundingBoxLeft + .5,
      top: Math.min(baseline - measured.actualBoundingBoxAscent - .5,
        gift ? bottom : bottom - iconSize * (alpha[3] - alpha[1])),
      color: colors[record.kind],
      icon: gift ? null : { x: left - iconSize * alpha[0], y: bottom - iconSize * alpha[3], size: iconSize },
    };
  }

  function svg(record, index, context, data) {
    const ink = layout(record, index, context, data.assetInk, data.capacity ?? 4);
    if (!ink) return "";
    if (ink.eye) return `<g class="imprint" data-imprint="${index}" data-imprint-space="${index}"
      data-resource="gaze" role="button" tabindex="0" aria-label="Imprint ${index + 1}: Gaze ${escape(ink.text)}">
      <title>Gaze: ${escape(ink.text)}</title><filter id="gaze-edge-${index}" x="-10%" y="-10%" width="120%"
        height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="${GAZE_EDGE_WIDTH}" result="edge"/>
        <feFlood flood-color="${GAZE_EDGE}"/><feComposite in2="edge" operator="in"/><feMerge><feMergeNode/>
        <feMergeNode in="SourceGraphic"/></feMerge></filter><g data-imprint-content><image data-icon
        href="/assets/gaze/${escape(record.value)}.png" filter="url(#gaze-edge-${index})"
        x="${ink.icon.x + ink.icon.width * GAZE_INSET}" y="${ink.icon.y + ink.icon.height * GAZE_INSET}"
        width="${ink.icon.width * (1 - 2 * GAZE_INSET)}" height="${ink.icon.height * (1 - 2 * GAZE_INSET)}"/></g></g>`;
    return `<g class="imprint" data-imprint="${index}" data-imprint-space="${index}"
      data-resource="${record.kind}" role="button" tabindex="0"
      aria-label="Imprint ${index + 1}: ${escape(record.kind)} ${escape(ink.text)}">
      <title>${escape(record.kind)}: ${escape(ink.text)}</title>
      <rect x="${ink.left - 3}" y="${ink.top - 3}" width="${ink.width + 6}"
        height="${ink.bottom - ink.top + 6}" rx="4" fill="transparent" stroke="transparent"/>
      <g data-imprint-content>${ink.icon ? `<image data-icon href="${data.assets[record.kind]}"
        x="${ink.icon.x}" y="${ink.icon.y}" width="${ink.icon.size}" height="${ink.icon.size}"/>` : ""}
      <text data-value-ink x="${ink.textX}" y="${ink.baseline}" font-family="Georgia,serif"
        font-size="${ink.size}" ${ink.gift ? 'font-style="italic"' : ""}
        fill="${ink.gift ? "url(#kindled-ink)" : ink.color}" stroke="#080f21"
        stroke-width="1" paint-order="stroke">${escape(ink.text)}</text></g></g>`;
  }

  function drawValue(ink, context) {
    context.font = ink.font;
    context.textAlign = "left"; context.textBaseline = "alphabetic";
    context.lineWidth = 1; context.lineJoin = "round"; context.strokeStyle = "#080f21";
    let fill = ink.color;
    if (ink.gift) {
      fill = context.createLinearGradient(0, ink.top, 0, ink.bottom);
      fill.addColorStop(0, "#fff0c6"); fill.addColorStop(.48, "#ece2ff"); fill.addColorStop(1, "#bfc2f2");
    }
    context.strokeText(ink.text, ink.textX, ink.baseline);
    context.fillStyle = fill; context.fillText(ink.text, ink.textX, ink.baseline);
  }

  function draw(record, index, context, assetInk, images, capacity = 4) {
    const ink = layout(record, index, context, assetInk, capacity);
    if (!ink) return null;
    context.save();
    if (ink.eye) {
      const gaze = images.gazeImprints?.[record.value];
      if (!gaze) throw new Error(`Missing Gaze Imprint artwork: ${record.value}.`);
      context.drawImage(gaze, ink.icon.x, ink.icon.y, ink.icon.width, ink.icon.height);
      context.restore();
      return ink;
    }
    if (ink.icon) context.drawImage(images[record.kind], ink.icon.x, ink.icon.y, ink.icon.size, ink.icon.size);
    drawValue(ink, context);
    context.restore();
    return ink;
  }

  function drawTracker(record, context, images, bounds) {
    const gift = record.kind === "gift", eye = record.kind === "gaze";
    const text = gift ? words[record.value] : eye ? "" : record.value;
    const font = `${gift ? "italic 48" : "60"}px Georgia`;
    const image = gift ? null : eye ? images.target ?? images[record.kind] : images[record.kind];
    if (!gift && !image) throw new Error(`Missing ${record.kind} Imprint artwork.`);
    context.save();
    context.font = font;
    const measured = context.measureText(text);
    const imageWidth = image ? image.naturalWidth || image.width : 0;
    const imageHeight = image ? image.naturalHeight || image.height : 0;
    const iconScale = image ? 56 / Math.max(imageWidth, imageHeight) : 0;
    const iconWidth = imageWidth * iconScale, iconHeight = imageHeight * iconScale;
    const textWidth = measured.actualBoundingBoxLeft + measured.actualBoundingBoxRight;
    const textHeight = measured.actualBoundingBoxAscent + measured.actualBoundingBoxDescent;
    const width = textWidth + (gift ? 0 : iconWidth + (eye ? 0 : 10)), height = Math.max(textHeight, iconHeight);
    const scale = Math.min(1, bounds.width / width, bounds.height / height);
    context.translate(bounds.x + (bounds.width - width * scale) / 2,
      bounds.y + (bounds.height - height * scale) / 2);
    context.scale(scale, scale);
    if (image) context.drawImage(image, 0, (height - iconHeight) / 2, iconWidth, iconHeight);
    if (!eye) drawValue({ gift, text, font, color: colors[record.kind],
      textX: (gift ? 0 : iconWidth + 10) + measured.actualBoundingBoxLeft,
      baseline: (height + measured.actualBoundingBoxAscent - measured.actualBoundingBoxDescent) / 2,
      top: (height - textHeight) / 2, bottom: (height + textHeight) / 2 }, context);
    context.restore();
  }
  const api = { landings, words, gazeNames: GAZE_NAMES, valueName, layout, svg, draw, drawTracker, gazeArtwork };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CosmicBadgerImprints = api;
})(globalThis);

(function (root) {
  "use strict";
  const CARD_IDS = Object.freeze(["hoot-and-behold", "an-eye-for-starlight", "a-little-swivel",
    "night-watch", "foresight", "three-perspectives", "owl-legacy"]);
  const TIMED_IDS = Object.freeze(["an-eye-for-starlight", "night-watch", "foresight", "three-perspectives"]);
  const giftAppearance = (id, status) => id === "owl-legacy" ? status
    : id === "hoot-and-behold" && status === "active" ? "active"
    : TIMED_IDS.includes(id) && status === "active" ? "shining" : "ready";
  function normalize(value, ids = ["hoot-and-behold"], version = 3, current = null) {
    const versions = version === 4 ? [1, 2, 3, 4] : [1, 2, 3];
    if (![3, 4].includes(version) || !value || !versions.includes(value.version) || !Number.isInteger(value.stage)
        || value.stage < 0 || value.stage > (value.version < 3 ? 3 : 5)
        || Object.keys(value).some(key => !(value.version === 1 ? ["version", "stage", "_sync"]
          : value.version === 2 ? ["version", "stage", "gifts", "_sync"]
          : ["version", "stage", "gifts", "activations", "_sync"]).includes(key))) {
      throw new Error("The saved Hoot preview must be one of its six visual states. Your draft is retained.");
    }
    const gifts = value.version === 1 ? ["hoot-and-behold"] : value.gifts;
    if (!Array.isArray(gifts) || gifts.some(id => !ids.includes(id)
        || (value.version < 4 && id !== "hoot-and-behold")) || new Set(gifts).size !== gifts.length) {
      throw new Error("Choose unique supported Owl Gifts. Your draft is retained.");
    }
    let stage = value.version < 3 ? [0, 2, 3, 5][value.stage] : value.stage;
    let activations = value.version < 3 ? 0 : value.activations;
    if (!Number.isInteger(activations) || activations < 0 || activations > 5) {
      throw new Error("Hoot supports zero to five recorded activations. Your draft is retained.");
    }
    let selected = [...gifts];
    if (version === 4 && value.version < 4 && current) {
      const prior = normalize(current, ids, 4);
      selected = prior.gifts.filter(id => id !== "hoot-and-behold" || gifts.includes(id));
      selected.push(...gifts.filter(id => !selected.includes(id)));
      if (value.version < 3) {
        activations = prior.activations;
        if (value.stage === [0, 0, 1, 2, 2, 3][prior.stage]) stage = prior.stage;
      }
    }
    return { version, stage, gifts: selected, activations };
  }
  function select(value, id, selected, ids = ["hoot-and-behold"], version = 3) {
    const state = normalize(value, ids, version);
    if (!ids.includes(id) || typeof selected !== "boolean") {
      throw new Error("Choose an existing Owl card and whether to show it. Your draft is retained.");
    }
    const gifts = selected ? state.gifts.includes(id) ? state.gifts : [...state.gifts, id]
      : state.gifts.filter(key => key !== id);
    return normalize({ ...state, gifts }, ids, version);
  }
  function visible(stage) {
    normalize({ version: 3, stage, gifts: [], activations: 0 });
    return { frameBase: stage === 1, frame: stage >= 2, feathers: stage >= 3,
      dialBase: stage === 4, dial: stage === 5 };
  }
  function legacyPieces(value) {
    const state = normalize(value, CARD_IDS, 4);
    return state.gifts.includes("hoot-and-behold") ? state.stage + 1 : 0;
  }
  function perspectiveNights(effect) {
    if (effect.startedDay === undefined) return { first: 0n, total: 5n, nights: [] };
    const current = BigInt(effect.endedDay ?? effect.currentDay) - BigInt(effect.startedDay);
    const total = BigInt(effect.totalNights), first = current > 11n ? current - 11n : 0n;
    const count = Number(total - first > 12n ? 12n : total - first);
    const credited = new Set(), byDay = new Map();
    for (const entry of effect.gazes) {
      const unique = !credited.has(entry.gaze);
      credited.add(entry.gaze);
      byDay.set(BigInt(entry.day) - BigInt(effect.startedDay),
        unique ? { kind: "counted", gaze: entry.gaze } : { kind: "passed" });
    }
    return { first, total, nights: Array.from({ length: count }, (_, index) => {
      const offset = first + BigInt(index);
      return byDay.get(offset) || { kind: offset < current
        || effect.endedDay !== null && effect.endedDay !== undefined && offset === current ? "passed" : "future" };
    }) };
  }
  function numberLayout(value, art) {
    if (typeof value !== "string" || !/^[0-9]{1,256}$/.test(value)) {
      throw new Error("The Eye Star bank must be a nonnegative whole number.");
    }
    let advance = 0, left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    const glyphs = [...value].map((digit, index) => {
      if (index) advance += art.kerning[value[index - 1] + digit];
      const metrics = art.digits[digit], sprite = art.sprites[`digit:${digit}`];
      const x = advance + metrics.x, y = metrics.y;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x + sprite[2]); bottom = Math.max(bottom, y + sprite[3]);
      advance += metrics.advance;
      return { digit, x, y };
    });
    return { glyphs, left, top, width: right - left, height: bottom - top };
  }
  function trackerPainter(getAtlas) {
    function sprite(context, name, x, y, size = 40) {
      root.CosmicBoardGifts.drawTrackerSprite(context, getAtlas(), name, x, y, size);
    }
    function paintPerspectives(context, track, x, y) {
      root.CosmicBoardGifts.drawNightCollection(track.nights, x, y, (night, left, top) => {
        sprite(context, night.kind === "counted" ? `counted:${night.gaze}` : night.kind,
          left, top);
      });
    }
    function drawBank(context, value, x, y) {
      const art = root.CosmicOwlGiftArt, atlas = getAtlas();
      const layout = numberLayout(value, art), star = art.sprites.star;
      const width = layout.width / 4 + 4 + star[2] / 4, fit = Math.min(1, 86 / width);
      const left = x + (90 - width * fit) / 2;
      for (const glyph of layout.glyphs) {
        const source = art.sprites[`digit:${glyph.digit}`];
        context.drawImage(atlas, ...source,
          left + (glyph.x - layout.left) / 4 * fit,
          y + (40 - layout.height / 4 * fit) / 2 + (glyph.y - layout.top) / 4 * fit,
          source[2] / 4 * fit, source[3] / 4 * fit);
      }
      context.drawImage(atlas, ...star, left + (layout.width / 4 + 4) * fit,
        y + (40 - star[3] / 4 * fit) / 2, star[2] / 4 * fit, star[3] / 4 * fit);
    }
    function extraNights(context, value, x, y) {
      context.font = "bold 15px system-ui"; context.textAlign = "center"; context.textBaseline = "middle";
      context.strokeStyle = "#071123"; context.fillStyle = "#95dcf2"; context.lineWidth = 2;
      const text = `+${value}`;
      context.strokeText(text, x, y, 30); context.fillText(text, x, y, 30);
    }
    function drawCues(canvas, id, effect) {
      const track = id === "three-perspectives" ? perspectiveNights(effect) : null;
      const rows = track ? Math.ceil(track.nights.length / 3) : 0;
      canvas.height = Math.ceil(Math.max(202, 8 + root.CosmicOwlGiftArt.rim + Math.max(0, rows - 1) * 38 + 20) * 4);
      const context = canvas.getContext("2d"), rim = 8 + root.CosmicOwlGiftArt.rim;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.save(); context.scale(4, 4);
      if (id === "an-eye-for-starlight") {
        const remaining = BigInt(effect.remaining);
        if (remaining > 1n) for (let index = 0; index < Number(remaining > 3n ? 3n : remaining); index++) {
          if (index === 2 && remaining > 3n) extraNights(context, remaining - 2n, 79, rim);
          else sprite(context, "moon", 7 + index * 27, rim - 18, 36);
        }
        drawBank(context, effect.storedStars, remaining === 1n ? 43 : remaining === 2n ? 71 : 85, rim - 20);
      } else if (id === "night-watch") {
        sprite(context, "moon", 64, rim - 24, 48);
        if (BigInt(effect.remaining) > 1n) extraNights(context, BigInt(effect.remaining) - 1n, 129, rim);
      } else if (id === "foresight") {
        root.CosmicBoardGifts.drawPredictionTrack(effect.remaining, rim,
          (name, x, y, size) => sprite(context, name, x, y, size),
          (x, y, size) => sprite(context, `gaze:${effect.prediction}`, x, y, size),
          (value, x, y) => extraNights(context, value, x, y));
      } else paintPerspectives(context, track, 50, rim);
      context.restore();
    }
    return { sprite, paintPerspectives, drawCues };
  }
  function attach(legacy, tooltips) {
    const { sprite, paintPerspectives, drawCues } = trackerPainter(() => images.get("tracker:atlas"));
    const layers = [...document.querySelectorAll("[data-hoot-layer]")];
    const area = document.querySelector("#owl-gift-area"), manager = document.querySelector("#owl-gift-manage");
    const popup = document.querySelector("#owl-gift-menu"), menu = document.querySelector("#owl-gift-menu-body");
    const status = document.querySelector("#hoot-status");
    const conflictControls = document.querySelector("#hoot-conflict-controls");
    const useShared = document.querySelector("#hoot-use-shared");
    const giftButtons = new Map();
    let images = new Map();
    const catalogKey = root.CosmicBoardState.STORAGE_KEY + ":hoot-catalog-v1";
    const listeners = new Set();
    let catalog = [], state = { version: 4, stage: 0, gifts: ["hoot-and-behold"], activations: 0 };
    let settled = false, commandPending = false, game = null, hasState = false;
    let prepared = false, artError = "", preparing, menuId = null, returnFocus = manager, popupReturnHome = null;
    const positionMenu = root.CosmicBoardGifts.anchorMenu(popup, () => returnFocus);
    popup.addEventListener("keydown", root.CosmicBoardGifts.cycleMenuTab);
    let appearancePrepared = false;
    const appearanceReady = Promise.all(layers.map(image =>
      root.CosmicBoardGifts.decodeImage(image, "Owl artwork"))).then(() => { appearancePrepared = true; });
    let cacheWarning = "", powerControls = null;
    let artworkRecoveryAttempts = 0, artworkRecoveryAfter = 0;
    let shared;
    let foresightPicker = null;
    let perspectivesPicker = null;
    const normalizeState = (value, current) => normalize(value, CARD_IDS, 4, current);
    function validateCatalog(entries, complete = false) {
      if (!Array.isArray(entries) || !entries.length || new Set(entries.map(g => g?.id)).size !== entries.length
          || complete && entries.length !== CARD_IDS.length
          || entries.some(g => !g || !CARD_IDS.includes(g.id) || typeof g.label !== "string" || typeof g.icon !== "string"
            || !g.boardIcons || typeof g.boardIcons.ready !== "string"
            || (g.id === "hoot-and-behold"
              ? typeof g.boardIcons.active !== "string" || !g.cost || g.cost.resource !== "clarity"
                || !Number.isInteger(g.cost.amount) || g.cost.amount < 1 || g.control !== "appearance"
                || !Array.isArray(g.stages) || g.stages.length !== 6 || g.stages.some(label => typeof label !== "string")
              : !["gift", "legacy"].includes(g.kind) || g.control !== "pending"
                || typeof g.usage !== "string" || typeof g.blocked !== "string" || !g.blocked
                || !Array.isArray(g.actions) || !g.actions.length || g.actions.some(label => typeof label !== "string")))) {
        throw new Error("The supported Owl Gift catalog is invalid.");
      }
      return entries.map(gift => ({ ...gift, kind: gift.id === "owl-legacy" ? "legacy" : "gift" }));
    }
    function loadImages(entries) {
      const next = new Map(), pending = [];
      for (const gift of entries) void tooltips?.warmCard?.(gift.id);
      function add(key, source, description, frame) {
        const image = new Image(); image.src = source; image.alt = "";
        pending.push(root.CosmicBoardGifts.decodeImage(image, description, area.closest("figure")).then(async () => {
          next.set(key, frame ? await root.CosmicBoardGifts.framedIcon(image) : image);
          if (key === "owl-legacy:ready") {
            next.set("owl-legacy:eyes", await root.CosmicBoardGifts.prepareOwlLegacyEyes(image));
          }
        }));
      }
      if (entries.some(gift => gift.id === "owl-legacy")) {
        add("legacy:clarity", "/assets/hoot/clarity-128.png", "Clarity");
      }
      for (const gift of entries) for (const appearance of Object.keys(gift.boardIcons)) {
        add(`${gift.id}:${appearance}`, gift.boardIcons[appearance], gift.label,
          gift.kind !== "legacy" && gift.id !== "hoot-and-behold");
      }
      add("tracker:atlas", root.CosmicOwlGiftArt.atlas, "Owl Gift trackers", false);
      for (const gift of entries.filter(gift => TIMED_IDS.includes(gift.id))) {
        add(`${gift.id}:shining`, `/assets/hoot/gift-trackers/${gift.id}-active.png`, gift.label, false);
      }
      return { images: next, ready: Promise.all(pending) };
    }
    function restoreCatalog() {
      try {
        const raw = localStorage.getItem(catalogKey);
        if (raw === null) return;
        catalog = validateCatalog(JSON.parse(raw));
        const preview = loadImages(catalog);
        images = preview.images;
        return preview.ready.then(render).catch(error => {
          if (prepared) return;
          cacheWarning = `Cached Owl artwork could not be shown: ${error.message}`;
          status.textContent = [artError, cacheWarning].filter(Boolean).join(" ");
        });
      } catch (error) {
        cacheWarning = `Cached Owl catalog could not be shown: ${error.message}`;
      }
    }
    function close(restoreFocus = true) {
      popup.hidden = true;
      returnFocus.setAttribute("aria-expanded", "false");
      manager.setAttribute("aria-expanded", "false");
      for (const button of giftButtons.values()) button.setAttribute("aria-expanded", "false");
      positionMenu();
      if (restoreFocus) (returnFocus.isConnected ? returnFocus : manager).focus();
      if (popupReturnHome) {
        popupReturnHome.append(popup);
        popupReturnHome = null;
      }
    }
    function pointerCard(event, fallback) {
      if (!event.detail) return fallback;
      const legacy = document.querySelector("#owl-hare-legacy-target");
      if (legacy && !legacy.hidden && !legacy.disabled) {
        const box = legacy.getBoundingClientRect();
        if (event.clientX >= box.left && event.clientX <= box.right
            && event.clientY >= box.top && event.clientY <= box.bottom) return "hare-legacy";
      }
      return [[null, manager], ...giftButtons,
        ...(legacy && !legacy.hidden && !legacy.disabled ? [["hare-legacy", legacy]] : [])].reduce((best, [id, button]) => {
        const box = button.getBoundingClientRect();
        const distance = Math.hypot(box.left + box.width / 2 - event.clientX, box.top + box.height / 2 - event.clientY);
        return distance < best.distance ? { id, distance } : best;
      }, { id: fallback, distance: Infinity }).id;
    }
    function open(id = null, anchor = null) {
      if (id === "hare-legacy") {
        close();
        document.querySelector("#owl-hare-legacy-target").click();
        return;
      }
      menuId = id;
      returnFocus = anchor || (id ? giftButtons.get(id) : manager);
      returnFocus.setAttribute("aria-expanded", "true");
      popup.classList.toggle("gift-manager", id === null);
      popup.hidden = false;
      manager.setAttribute("aria-expanded", String(id === null));
      for (const [key, button] of giftButtons) button.setAttribute("aria-expanded", String(key === id));
      menu.replaceChildren();
      menu.style.maxHeight = "";
      powerControls = null;
      foresightPicker = null;
      perspectivesPicker = null;
      const heading = document.querySelector("#owl-gift-menu-title");
      heading.textContent = id ? catalog.find(gift => gift.id === id).label : "Owl Gifts";
      if (id) root.CosmicBoardGifts.headingArt(heading, giftButtons.get(id)?.firstElementChild);
      if (id === null) {
        for (const gift of catalog) {
          menu.append(root.CosmicBoardGifts.visibilityChoice(gift.id, gift.label, state.gifts.includes(gift.id), input => {
            if (!shared.canAct()) return;
            state = select(state, gift.id, input.checked, CARD_IDS, 4);
            render(); shared.edited({ immediate: true });
          }, images.get(`${gift.id}:ready`)));
        }
      } else if (id !== "hoot-and-behold") {
        const gift = catalog.find(gift => gift.id === id);
        if (id === "owl-legacy") {
          if (game) powerControls = root.CosmicBoardGifts.owlPowerControls(menu, game);
          const progress = document.createElement("p");
          progress.id = "owl-legacy-awakening-progress";
          progress.className = "owl-gift-usage";
          menu.append(progress);
          const label = document.createElement("label"), input = document.createElement("input");
          input.id = "owl-legacy-clarity-correction"; input.type = "text"; input.inputMode = "numeric";
          input.required = true; input.maxLength = 256; input.pattern = "[0-9]+";
          input.value = game?.owlLegacy?.()?.gained ?? "";
          input.addEventListener("input", () => { input.dataset.edited = "true"; });
          label.append(document.createTextNode("Adjust awakening Clarity"), input);
          const save = document.createElement("button");
          save.type = "button"; save.dataset.legacyProgressCorrect = ""; save.textContent = "Apply";
          save.addEventListener("click", () => {
            if (input.reportValidity()) void game?.correctLegacyProgress(input.value);
          });
          const correction = document.createElement("div");
          correction.className = "menu-correction"; correction.append(label, save);
          menu.append(correction);
        }
        const reason = document.createElement("p");
        reason.id = "owl-card-action-blocker";
        reason.textContent = id === "owl-legacy" ? "" : gift.blocked;
        reason.hidden = !reason.textContent;
        menu.append(reason);
        if (id === "foresight") {
          foresightPicker = root.CosmicOwlBoard.createGazePicker({
            id: "foresight-prediction", label: "Predicted Gaze" });
          foresightPicker.element.addEventListener("change", renderMenu);
          menu.append(foresightPicker.element);
        }
        if (id === "three-perspectives") {
          const progress = document.createElement("canvas");
          progress.className = "owl-perspectives-track";
          progress.width = 104; progress.height = 32;
          progress.setAttribute("role", "img"); menu.append(progress);
          const label = document.createElement("label"), night = document.createElement("input");
          night.id = "perspectives-night"; night.type = "text"; night.inputMode = "numeric";
          night.maxLength = 256; night.required = true; night.pattern = "[0-9]*[1-9][0-9]*";
          const attempt = game?.perspectives?.();
          night.value = attempt?.startedDay === undefined ? "" :
            String(BigInt(attempt.endedDay ?? attempt.currentDay) - BigInt(attempt.startedDay) + 1n);
          night.addEventListener("input", renderMenu);
          label.append(document.createTextNode("Adjust attempt night"), night); menu.append(label);
          perspectivesPicker = root.CosmicOwlBoard.createGazePicker({
            id: "perspectives-focus", label: "Night focus" });
          perspectivesPicker.element.addEventListener("change", renderMenu);
          menu.append(perspectivesPicker.element);
          const correct = document.createElement("button");
          correct.type = "button"; correct.dataset.perspectivesCorrect = ""; correct.textContent = "Apply focus";
          correct.addEventListener("click", () => {
            if (!night.reportValidity()) return;
            const day = perspectiveDay(game?.perspectives?.(), night.value);
            if (day !== null) void game?.correctPerspectives(day, perspectivesPicker.value);
          });
          menu.append(correct);
        }
        const actions = document.createElement("div");
        actions.className = "menu-actions"; menu.append(actions);
        for (const label of gift.actions) {
          const action = document.createElement("button");
          action.type = "button"; action.textContent = label; action.disabled = true;
          if (label === "Invoke") action.classList.add("menu-invoke");
          if (id === "an-eye-for-starlight" && label === "Invoke" && game) {
            action.dataset.eyeInvoke = "";
            action.addEventListener("click", () => { void game.invokeEye(); });
          }
          if (id === "night-watch" && label === "Invoke" && game) {
            action.dataset.nightWatchInvoke = "";
            action.addEventListener("click", () => { void game.invokeNightWatch(); });
          }
          if (id === "foresight" && label === "Invoke" && game) {
            action.dataset.foresightInvoke = "";
            action.addEventListener("click", () => { void game.invokeForesight(foresightPicker.value); });
          }
          if (id === "a-little-swivel" && label === "Invoke" && game) {
            action.dataset.swivelInvoke = "";
            action.addEventListener("click", () => { void game.invokeSwivel(); });
          }
          if (id === "three-perspectives" && label === "Invoke" && game) {
            action.dataset.perspectivesInvoke = "";
            action.addEventListener("click", () => { void game.invokePerspectives(); });
          }
          action.setAttribute("aria-describedby", reason.id); actions.append(action);
        }
        if (["an-eye-for-starlight", "night-watch", "foresight", "three-perspectives"].includes(id)) {
          addCorrection("duration", "Adjust nights remaining", "[0-9]*[1-9][0-9]*",
            value => game?.correctDuration(id, value));
        }
        if (id === "an-eye-for-starlight") {
          addCorrection("eyeBank", "Adjust stored Stars", "[0-9]+", value => game?.correctEyeBank(value));
        }
        function addCorrection(key, title, pattern, apply) {
          const label = document.createElement("label"), input = document.createElement("input");
          input.id = `owl-${key}-correction`; input.type = "text"; input.inputMode = "numeric";
          input.maxLength = 256; input.required = true; input.pattern = pattern;
          input.addEventListener("input", () => { input.dataset.edited = "true"; });
          label.append(document.createTextNode(title), input);
          const save = document.createElement("button");
          save.type = "button"; save.dataset[`${key}Correct`] = ""; save.textContent = "Apply";
          save.addEventListener("click", () => {
            if (input.reportValidity()) void apply(input.value);
          });
          const correction = document.createElement("div");
          correction.dataset.correction = key;
          correction.className = "menu-correction"; correction.append(label, save);
          menu.append(correction);
        }
        const label = document.createElement("label"), input = document.createElement("input");
        label.className = "owl-gift-visibility";
        input.type = "checkbox"; input.value = id; input.checked = true;
        input.addEventListener("change", () => {
          if (!shared.canAct()) return;
          state = select(state, id, input.checked, CARD_IDS, 4);
          render(); shared.edited({ immediate: true }); close();
        });
        label.append(input, document.createTextNode("Show on board")); menu.append(label);
      } else {
        const gift = catalog.find(gift => gift.id === id);
        const activation = document.createElement("button");
        activation.type = "button"; activation.dataset.hootActivate = "";
        activation.classList.add("menu-invoke");
        activation.textContent = "Invoke · 1 Clarity";
        activation.addEventListener("click", () => {
          if (!settled || !prepared || !shared.canAct()) return;
          void game?.invokeHoot();
        });
        const reason = document.createElement("p");
        reason.id = "owl-card-action-blocker";
        activation.setAttribute("aria-describedby", reason.id);
        menu.append(reason, activation);
        const correctionLabel = document.createElement("label"), correction = document.createElement("input");
        correction.id = "hoot-activation-correction"; correction.type = "number";
        correction.min = "0"; correction.max = "5"; correction.step = "1";
        correction.value = String(state.activations);
        correction.addEventListener("input", () => { correction.dataset.edited = "true"; });
        correctionLabel.append(document.createTextNode("Adjust activations"), correction);
        const correct = document.createElement("button");
        correct.type = "button"; correct.dataset.hootCorrect = ""; correct.textContent = "Apply";
        correct.addEventListener("click", () => {
          if (!correction.value || !correction.reportValidity()) return;
          void game?.correctHoot(correction.valueAsNumber);
        });
        const correctionRow = document.createElement("div");
        correctionRow.className = "menu-correction"; correctionRow.append(correctionLabel, correct);
        menu.append(correctionRow);
        const appearance = document.createElement("fieldset"), legend = document.createElement("legend");
        appearance.className = "menu-appearance"; legend.textContent = "Appearance";
        appearance.append(legend);
        gift.stages.forEach((label, stage) => {
          const button = document.createElement("button");
          button.type = "button"; button.dataset.hootStage = String(stage);
          button.textContent = label;
          button.addEventListener("click", () => {
            if (!prepared || !shared.canAct()) return;
            state = normalizeState({ ...state, stage });
            render(); shared.edited({ immediate: true }); close();
          });
          appearance.append(button);
        });
        menu.append(appearance);
      }
      if (id) {
        const states = document.createElement("fieldset");
        const legend = document.createElement("legend");
        legend.textContent = "Status";
        states.append(legend);
        root.CosmicBoardGifts.stateChoices((label, change) => {
          const button = document.createElement("button");
          button.type = "button"; button.textContent = label;
          button.addEventListener("click", change); states.append(button); return button;
        }, { id, state: game?.giftStatus?.(id) }, next => {
          if (next === game?.giftStatus?.(id)) return;
          void game?.correctGiftStatus(id, next,
            id === "foresight" && next === "active" ? foresightPicker.value : undefined);
        });
        menu.prepend(states);
        if (id !== "owl-legacy") {
          const nodes = [...menu.querySelectorAll(".menu-correction, .menu-appearance"),
            ...["#perspectives-night", "#perspectives-focus", "[data-perspectives-correct]"]
              .flatMap(selector => {
                const node = menu.querySelector(selector);
                return node ? [node.closest("label") ?? node] : [];
              })];
          if (nodes.length) {
            const details = root.CosmicBoardGifts.moreCorrections(menu, nodes);
            menu.insertBefore(details, menu.querySelector(".owl-gift-visibility"));
            if (perspectivesPicker) {
              details.addEventListener("toggle", () => {
                if (!details.isConnected || popup.hidden) return;
                // If revealing Apply would split the tracker, start just below it instead.
                menu.style.maxHeight = "";
                const track = menu.querySelector(".owl-perspectives-track");
                if (details.open && !track.hidden) {
                  const overflow = menu.scrollHeight - menu.clientHeight;
                  const top = track.offsetTop - menu.offsetTop;
                  const bottom = top + track.offsetHeight;
                  if (overflow > top && overflow < bottom) {
                    menu.style.maxHeight = `${menu.scrollHeight - bottom}px`;
                  }
                }
                // Keep the disclosure reachable even when the whole section cannot fit.
                menu.scrollTop = details.open ? details.offsetTop - menu.offsetTop : 0;
              });
            }
          }
        }
      }
      renderMenu();
      positionMenu();
      const entry = menu.querySelector("[data-gift-status]")
        ? root.CosmicBoardGifts.statusEntry(menu, document.querySelector("#owl-gift-done"))
        : menu.querySelector('[aria-pressed="true"]') || menu.querySelector("input, button");
      entry?.focus();
    }
    function clarityAmount(progress) {
      return progress ? `${progress.gained}/${progress.target}` : "\u2014";
    }
    function render() {
      manager.disabled = !prepared || commandPending;
      const visibility = visible(state.stage);
      for (const layer of layers) layer.style.visibility = visibility[layer.dataset.hootLayer] ? "visible" : "hidden";
      for (const [id, button] of giftButtons) if (!state.gifts.includes(id)) {
        button.remove(); giftButtons.delete(id);
      }
      const regular = state.gifts.filter(id => id !== "owl-legacy");
      manager.style.gridColumn = String(regular.length === 6 ? 4 : 1 + regular.length % 3);
      manager.style.gridRow = String(regular.length === 6 ? 2 : 1 + Math.floor(regular.length / 3));
      for (const id of state.gifts) {
        const gift = catalog.find(item => item.id === id);
        const timed = TIMED_IDS.includes(id);
        const giftStatus = game ? game.giftStatus?.(id)
          : id === "hoot-and-behold" && state.stage > 0 ? "active" : "ready";
        if (!giftStatus) continue;
        const appearance = giftAppearance(id, giftStatus);
        const image = id === "owl-legacy" ? images.get("owl-legacy:eyes")?.[game?.currentGaze() ?? "none"][appearance]
          : images.get(`${id}:${appearance}`);
        if (!gift || !image) continue;
        if (!giftButtons.has(id)) {
          const button = document.createElement("button");
          button.type = "button"; button.className = "owl-owned-gift";
          button.dataset.owlGift = id;
          button.setAttribute("aria-haspopup", "dialog"); button.setAttribute("aria-controls", popup.id);
          button.setAttribute("aria-expanded", "false");
          button.addEventListener("click", event => open(pointerCard(event, id)));
          tooltips?.bindCard(button, id);
          if (gift.kind === "legacy") {
            button.classList.add("owl-owned-legacy");
            area.parentElement.insertBefore(button, area);
          } else area.insertBefore(button, manager);
          giftButtons.set(id, button);
        }
        const button = giftButtons.get(id);
        button.disabled = !prepared || commandPending;
        if (gift.kind === "legacy") {
          const slot = root.CosmicOwlBoard.legacySlots(!!legacy.read())[1];
          Object.assign(button.style, { left: `${slot.x / 551 * 100}%`, top: `${slot.y / root.CosmicOwlBoard.BOARD_HEIGHT * 100}%`,
            width: `${slot.width / 551 * 100}%`, height: `${slot.height / root.CosmicOwlBoard.BOARD_HEIGHT * 100}%` });
        }
        if (regular.includes(id)) {
          const index = regular.indexOf(id);
          if (area.children[index] !== button) area.insertBefore(button, area.children[index]);
          button.style.gridColumn = String(1 + index % 3); button.style.gridRow = String(1 + Math.floor(index / 3));
        }
        const label = id === "hoot-and-behold"
          ? `${gift.label}: ${gift.stages[state.stage]}. Open Gift controls`
          : id === "owl-legacy" ? `${gift.label}: ${root.CosmicBoardGifts.STATES[giftStatus]}. Open card controls`
          : `${gift.label}. Open card controls`;
        if (button.firstElementChild !== image) button.replaceChildren(image);
        button.setAttribute("aria-label", label);
        if (id === "owl-legacy") {
          const progress = game?.owlLegacy?.();
          const amount = clarityAmount(progress);
          const tracking = root.CosmicBoardGifts.legacyTrackerVisible(giftStatus);
          if (tracking) button.setAttribute("aria-label", `${gift.label}: ${root.CosmicBoardGifts.STATES[giftStatus]}; `
            + `${amount} recorded Clarity toward awakening. Open card controls`);
          let counter = button.querySelector(".owl-legacy-progress");
          if (!tracking) {
            counter?.remove();
          } else if (!counter) {
            counter = document.createElement("canvas");
            counter.className = "owl-gift-cues owl-legacy-progress";
            counter.width = 192; counter.height = 64;
            counter.setAttribute("aria-hidden", "true");
            Object.assign(counter.style, { left: "-10%", top: "100%", width: "120%", height: "auto" });
            button.append(counter);
          }
          if (tracking) root.CosmicBoardGifts.drawOwlLegacyProgress(counter, images.get("legacy:clarity"), amount);
          let power = button.querySelector(".owl-power-level");
          const level = game?.owlPower?.()?.level ?? 0;
          if (!level) power?.remove();
          else {
            if (!power) {
              power = document.createElement("canvas");
              power.className = "owl-gift-cues owl-power-level"; power.width = 256; power.height = 80;
              power.setAttribute("aria-hidden", "true");
              Object.assign(power.style, { left: "0", top: "145%", width: "100%", height: "auto" });
              button.append(power);
            }
            const drawing = power.getContext("2d");
            drawing.clearRect(0, 0, power.width, power.height);
            root.CosmicBoardGifts.drawOwlPower(drawing, level, 128, 40, 256);
            button.setAttribute("aria-label", `${button.getAttribute("aria-label")}; power level ${level}`);
          }
        }
        if (timed && game) {
          const isEye = id === "an-eye-for-starlight";
          const effect = isEye ? game.eye() : id === "foresight" ? game.foresight?.() ?? null
            : id === "three-perspectives" ? game.perspectives?.() ?? null : game.nightWatch?.() ?? null;
          const shining = giftStatus === "active";
          const statusLabel = root.CosmicBoardGifts.STATES[giftStatus];
          button.dataset.effectState = effect ? statusLabel : "unknown";
          const description = effect ? `${statusLabel}; ${effect.remaining} Nights; `
            + (isEye ? `${effect.storedStars} stored Stars` : id === "foresight"
              ? foresightDescription(effect) : id === "three-perspectives"
                ? perspectivesDescription(effect) : "protects Owl's Streak")
            : "automatic state not available";
          button.setAttribute("aria-label", `${gift.label}: ${description}. Open Gift controls`);
          let nights = button.querySelector(".owl-gift-cues");
          if (effect && shining && images.has("tracker:atlas")) {
            if (!nights) {
              nights = document.createElement("canvas");
              nights.className = `owl-gift-cues ${isEye ? "owl-eye-bank" : "owl-gift-nights"}`;
              nights.width = 176 * 4; nights.height = 202 * 4;
              nights.setAttribute("aria-hidden", "true"); button.append(nights);
            }
            drawCues(nights, id, effect);
          } else nights?.remove();
        }
        if (id === "a-little-swivel" && game) {
          const swivel = game.swivel?.() ?? null;
          const direction = swivel ? swivel.reversed ? "counterclockwise" : "clockwise" : "unavailable";
          button.setAttribute("aria-label", `${gift.label}: cycle direction ${direction}. Open Gift controls`);
          let marker = button.querySelector(".owl-gift-direction");
          if (swivel && game.hasInvokedSwivel?.() && images.has("tracker:atlas")) {
            if (!marker) {
              marker = document.createElement("canvas"); marker.className = "owl-gift-cues owl-gift-direction";
              marker.width = 176 * 4; marker.height = 202 * 4;
              marker.setAttribute("aria-hidden", "true"); button.append(marker);
            }
            const context = marker.getContext("2d");
            context.clearRect(0, 0, marker.width, marker.height);
            context.save(); context.scale(4, 4);
            sprite(context, swivel.reversed ? "direction-reversed" : "direction", 68, 8 + root.CosmicOwlGiftArt.rim - 20);
            context.restore();
          } else marker?.remove();
        }
      }
      renderMenu();
      document.querySelector("#hoot-shell").dataset.stage = String(state.stage);
      for (const listener of listeners) listener();
    }
    function renderMenu() {
      for (const button of menu.querySelectorAll("[data-gift-status]")) {
        const next = button.dataset.giftStatus;
        const selected = game?.giftStatus?.(menuId) === next;
        if (!selected) button.removeAttribute("aria-describedby");
        const needsPrediction = menuId === "foresight" && next === "active" && !selected && !foresightPicker?.value;
        button.setAttribute("aria-pressed", String(selected));
        button.disabled = commandPending || !prepared || !game?.canCorrectGiftStatus?.(menuId)
          || needsPrediction;
        if (needsPrediction) button.title = "Choose a prediction first.";
        else button.removeAttribute("title");
      }
      const activation = menu.querySelector("[data-hoot-activate]");
      if (activation) {
        activation.disabled = commandPending || !prepared || !settled || !shared?.canAct() || !game?.canInvokeHoot?.();
        activation.disabled ||= game?.giftStatus?.(menuId) !== "ready";
      }
      const correction = menu.querySelector("[data-hoot-correct]");
      if (correction) {
        correction.disabled = commandPending || !prepared || !settled || !shared?.canAct() || !game?.canCorrectHoot?.();
        const input = menu.querySelector("#hoot-activation-correction");
        input.disabled = correction.disabled;
        if (input.dataset.edited !== "true") input.value = String(state.activations);
      }
      const legacyCorrection = menu.querySelector("[data-legacy-progress-correct]");
      powerControls?.update();
      if (legacyCorrection) {
        legacyCorrection.parentElement.hidden = game?.giftStatus?.(menuId) !== "ready";
        const progress = game?.owlLegacy?.();
        const text = menu.querySelector("#owl-legacy-awakening-progress");
        text.textContent = `Clarity: ${clarityAmount(progress)}`;
        text.hidden = legacyCorrection.parentElement.hidden;
        legacyCorrection.disabled = commandPending || !prepared || !settled || !shared?.canAct()
          || !game?.canCorrectLegacyProgress?.();
        const input = menu.querySelector("#owl-legacy-clarity-correction");
        input.disabled = legacyCorrection.disabled;
        if (input.dataset.edited !== "true") input.value = progress?.gained ?? "";
      }
      for (const button of menu.querySelectorAll("[data-hoot-stage]")) {
        button.setAttribute("aria-pressed", String(Number(button.dataset.hootStage) === state.stage));
        button.disabled = commandPending || !prepared || !shared?.canAct()
          || game?.giftStatus?.("hoot-and-behold") !== "active";
      }
      for (const input of menu.querySelectorAll("input")) {
        if (input.type !== "checkbox") continue;
        input.checked = state.gifts.includes(input.value);
        input.disabled = commandPending || !prepared || !shared?.canAct();
      }
      for (const [selector, readEffect, canInvoke, name, cost] of [
        ["[data-eye-invoke]", "eye", "canInvokeEye", "Eye", "4 shared Dust"],
        ["[data-night-watch-invoke]", "nightWatch", "canInvokeNightWatch", "Night Watch", "2 Clarity"],
      ]) {
        const invoke = menu.querySelector(selector);
        if (!invoke) continue;
        const effect = game[readEffect]?.() ?? null;
        invoke.disabled = commandPending || !effect || !game[canInvoke]?.();
        invoke.textContent = `Invoke · ${cost.replace("shared ", "")}`;
        menu.querySelector("#owl-card-action-blocker").textContent = effect
          ? ""
          : `The automatic ${name} state is unavailable; Invoke is disabled.`;
      }
      const swivelInvoke = menu.querySelector("[data-swivel-invoke]");
      if (swivelInvoke) {
        const swivel = game.swivel?.() ?? null;
        swivelInvoke.disabled = commandPending || !swivel || !game.canInvokeSwivel?.();
        swivelInvoke.textContent = "Invoke · 1 Dust";
        menu.querySelector("#owl-card-action-blocker").textContent = swivel
          ? ""
          : "The automatic Swivel state is unavailable; Invoke is disabled.";
      }
      const forecast = menu.querySelector("[data-foresight-invoke]");
      if (forecast) {
        const effect = game.foresight?.() ?? null, prediction = foresightPicker;
        const active = effect && BigInt(effect.remaining) > 0n;
        if (active) prediction.value = effect.prediction;
        else if (prediction.element.dataset.locked === "true") prediction.value = "";
        prediction.element.dataset.locked = String(!!active);
        prediction.disabled = commandPending || !effect || !!active || !game.canChooseForesight?.();
        prediction.update(game.currentGaze?.() ?? null, game.swivel?.() ?? null);
        forecast.disabled = commandPending || !effect || !game.canInvokeForesight?.(prediction.value);
        forecast.textContent = "Invoke · 2 Clarity";
        menu.querySelector("#owl-card-action-blocker").textContent = effect
          ? ""
          : "The automatic Foresight state is unavailable; Invoke is disabled.";
      }
      const perspectives = menu.querySelector("[data-perspectives-invoke]");
      if (perspectives) {
        const effect = game.perspectives?.() ?? null;
        perspectives.disabled = commandPending || !effect || !game.canInvokePerspectives?.();
        perspectives.textContent = "Invoke · 3 Clarity";
        menu.querySelector("#owl-card-action-blocker").textContent = effect
          ? ""
          : "The automatic Three Perspectives state is unavailable; Invoke is disabled.";
        const progress = menu.querySelector(".owl-perspectives-track");
        const shining = game.giftStatus?.("three-perspectives") === "active";
        progress.hidden = !effect || !shining;
        if (effect && shining) {
          drawPerspectiveTrack(progress, effect);
          progress.setAttribute("aria-label", perspectivesDescription(effect));
        }
        const night = menu.querySelector("#perspectives-night");
        const status = game.giftStatus?.("three-perspectives");
        if (night.dataset.attemptStatus && night.dataset.attemptStatus !== status) {
          night.value = shining ? String(BigInt(effect.currentDay) - BigInt(effect.startedDay) + 1n) : "";
          perspectivesPicker.value = "";
        }
        night.dataset.attemptStatus = status || "";
        night.disabled = commandPending || !shining || effect?.startedDay === undefined;
        const day = perspectiveDay(effect, night.value);
        perspectivesPicker.disabled = night.disabled;
        perspectivesPicker.update(game.currentGaze?.() ?? null, game.swivel?.() ?? null);
        menu.querySelector("[data-perspectives-correct]").disabled = commandPending
          || day === null || !game.canCorrectPerspectives?.(day, perspectivesPicker.value);
      }
      for (const [key, selector, canEdit, read] of [
        ["duration", "[data-duration-correct]", () => game?.canCorrectDuration?.(menuId), () => game?.duration?.(menuId)],
        ["eyeBank", "[data-eye-bank-correct]", () => game?.canCorrectEyeBank?.(), () => game?.eye?.()?.storedStars],
      ]) {
        const apply = menu.querySelector(selector);
        if (!apply) continue;
        apply.disabled = commandPending || !canEdit();
        const input = menu.querySelector(`#owl-${key}-correction`);
        const status = game?.giftStatus?.(menuId);
        if (input.dataset.attemptStatus && input.dataset.attemptStatus !== status) delete input.dataset.edited;
        input.dataset.attemptStatus = status || "";
        input.disabled = apply.disabled;
        if (input.dataset.edited !== "true") input.value = read() ?? "";
      }
      for (const button of menu.querySelectorAll("[data-eye-invoke], [data-night-watch-invoke], [data-foresight-invoke], [data-swivel-invoke], [data-perspectives-invoke]")) {
        button.disabled ||= game?.giftStatus?.(menuId) !== "ready";
      }
      if (foresightPicker) {
        const corrections = menu.querySelector(".menu-more-corrections");
        const home = game?.giftStatus?.(menuId) === "ready" ? menu : corrections;
        const summary = corrections.querySelector("summary");
        const caption = home === menu ? "Adjust nights" : "Prediction and nights";
        if (summary.textContent !== caption) summary.textContent = caption;
        if (foresightPicker.element.parentElement !== home) {
          if (home === menu) menu.insertBefore(foresightPicker.element, menu.querySelector(".menu-actions"));
          else home.append(foresightPicker.element);
        }
      }
      const blocker = menu.querySelector("#owl-card-action-blocker");
      if (blocker) {
        if (activation || !blocker.textContent) {
          blocker.textContent = game?.giftStatus?.(menuId) === "ready"
            ? game.owlInvokeBlocker?.(menuId, foresightPicker?.value) || "" : "";
        }
        blocker.hidden = !blocker.textContent;
        const selected = menu.querySelector('[data-gift-status][aria-pressed="true"]');
        if (selected && !blocker.hidden) selected.setAttribute("aria-describedby", blocker.id);
        else selected?.removeAttribute("aria-describedby");
      }
    }
    function foresightDescription(effect) {
      if (!effect.prediction) return "no prediction yet";
      const predicted = root.CosmicOwlBoard.GAZES[effect.prediction];
      if (effect.outcome === "ended") return `previous prediction: ${predicted}; ended manually without settlement`;
      if (BigInt(effect.remaining) > 0n) return `locked prediction: ${predicted}`;
      const actual = root.CosmicOwlBoard.GAZES[effect.actualGaze] || "None";
      return `last prediction: ${predicted}; ${effect.prediction === effect.actualGaze ? "matched" : "missed"} (${actual})`;
    }
    function perspectivesDescription(effect) {
      if (effect.outcome === "ended") return "attempt ended manually; no active challenge";
      if (BigInt(effect.remaining) === 0n) return effect.outcome === "success"
        ? "attempt completed; 2 Stars awarded; no active challenge"
        : effect.outcome === "expired" ? "attempt expired; no active challenge" : "no active challenge";
      const count = new Set(effect.gazes.map(entry => entry.gaze)).size;
      const counted = effect.gazes.map(entry => `night ${BigInt(entry.day) - BigInt(effect.startedDay) + 1n}: `
        + root.CosmicOwlBoard.GAZES[entry.gaze]).join(", ") || "none";
      return `${count}/3 distinct Gazes; ${counted}; ${Math.max(0, 3 - count)} left`;
    }
    function perspectiveDay(effect, night) {
      return effect?.startedDay !== undefined && /^[0-9]{1,256}$/.test(night) && BigInt(night) > 0n
        ? String(BigInt(effect.startedDay) + BigInt(night) - 1n) : null;
    }
    function drawPerspectiveTrack(canvas, effect) {
      canvas.hidden = BigInt(effect.remaining) === 0n;
      if (canvas.hidden) return;
      const track = perspectiveNights(effect);
      canvas.width = 116 * 4; canvas.height = Math.max(2, Math.ceil(track.nights.length / 3)) * 38 * 4 + 8;
      const context = canvas.getContext("2d");
      context.save(); context.scale(4, 4);
      paintPerspectives(context, track, 20, 20);
      context.restore();
      canvas.title = BigInt(effect.remaining) > 0n
        ? `Nights ${track.first + 1n}-${track.first + BigInt(track.nights.length)} of ${track.total}; ${effect.remaining} remaining`
        : "No active challenge";
    }
    shared = root.CosmicBoardState.create({
      endpoint: "/hoot-preview-state-v4", label: "local Owl Gifts", normalize: normalizeState,
      automaticDraftRecovery: true, recoverWrites: true,
      storageKey: root.CosmicBoardState.STORAGE_KEY + ":hoot-preview-v1",
      recoveryKey: root.CosmicBoardState.RECOVERY_KEY + ":hoot-preview-v1",
      read: () => normalizeState(state),
      apply(value) { state = normalizeState(value); hasState = true; render(); },
      valid: () => prepared,
      initialize: () => ({ version: 4, stage: 0, gifts: ["hoot-and-behold"], activations: 0 }),
      notify(info) {
        settled = info.loaded && !info.pending && !info.dirty && !info.error && !info.conflict;
        status.textContent = [artError, cacheWarning, info.error, info.warning].filter(Boolean).join(" ");
        conflictControls.hidden = !info.conflict;
        useShared.disabled = info.pending;
        render();
      },
    });
    async function prepare() {
      if (prepared) return;
      if (preparing) return preparing;
      preparing = (async () => {
          const response = await fetch("/owl-gift-catalog-v2", { signal: AbortSignal.timeout(10000) });
          if (!response.ok) throw new Error(`Owl Gift catalog: HTTP ${response.status}`);
          const entries = validateCatalog(await response.json(), true);
          const next = loadImages(entries);
          await Promise.all([appearanceReady, next.ready]);
          catalog = entries; images = next.images;
          cacheWarning = "";
          try { localStorage.setItem(catalogKey, JSON.stringify(entries)); }
          catch (error) { root.CosmicBoardState.observeFailure(error, null, "recovery"); }
          prepared = true; artError = ""; render();
        })()
        .catch(error => {
          artError = `Hoot artwork could not load: ${error.message}`;
          status.textContent = artError;
          throw error;
        }).finally(() => { preparing = null; });
      return preparing;
    }
    async function recoverStartup() {
      if (artError && !prepared && !preparing && artworkRecoveryAttempts < 3) {
        const now = Date.now();
        if (now < artworkRecoveryAfter) return false;
        artworkRecoveryAfter = now + [1000, 3000, 30000][artworkRecoveryAttempts];
        artworkRecoveryAttempts++;
        try {
          await prepare();
          artworkRecoveryAttempts = 0;
          if (!shared.loaded()) return await shared.load({ automaticRecovery: true });
        } catch {
          return false;
        }
      }
      return shared.recoverStartup();
    }
    async function start() {
      try { await shared.load({ beforeApply: prepare() }); }
      catch (error) { status.textContent = `Local Owl Gifts unavailable: ${error.message}`; }
    }
    manager.addEventListener("click", event => open(pointerCard(event, null)));
    document.querySelector("#owl-gift-done").addEventListener("click", () => close());
    document.addEventListener("keydown", event => { if (!popup.hidden && event.key === "Escape") { event.preventDefault(); close(); } });
    document.addEventListener("click", event => {
      if (!popup.hidden && !popup.contains(event.target) && !area.contains(event.target)
          && ![...giftButtons.values()].some(button => button.contains(event.target))) close(false);
    });
    useShared.addEventListener("click", () => shared.load({ discard: true }));
    legacy.onChange(render);
    const previewSettled = restoreCatalog();
    shared.restorePreview();
    render();
    const ready = start();
    return {
      ready, previewSettled,
      openCard(id, target, container) {
        const original = giftButtons.get(id);
        if (!original || original.disabled) return false;
        popupReturnHome ??= popup.parentElement;
        container.append(popup);
        open(id, target);
        return true;
      },
      presentationReady: appearanceReady,
      renderAppearance(context, { frame, interior }) {
        if (!appearancePrepared) return;
        const visibility = visible(state.stage);
        for (const image of layers) {
          const key = image.dataset.hootLayer;
          if (!visibility[key]) continue;
          if (key !== "frame" && key !== "frameBase") {
            context.drawImage(image, interior.x, interior.y, interior.width, interior.height);
            continue;
          }
          // Keep the original corners and border thickness when fitting a wider board.
          const inset = 320, scale = Math.min(frame.width / image.naturalWidth, frame.height / image.naturalHeight);
          const xs = [0, inset, image.naturalWidth - inset, image.naturalWidth];
          const ys = [0, inset, image.naturalHeight - inset, image.naturalHeight];
          const dx = [frame.x, frame.x + inset * scale, frame.x + frame.width - inset * scale, frame.x + frame.width];
          const dy = [frame.y, frame.y + inset * scale, frame.y + frame.height - inset * scale, frame.y + frame.height];
          for (let row = 0; row < 3; row++) for (let column = 0; column < 3; column++) {
            context.drawImage(image, xs[column], ys[row], xs[column + 1] - xs[column], ys[row + 1] - ys[row],
              dx[column], dy[row], dx[column + 1] - dx[column], dy[row + 1] - dy[row]);
          }
        }
      },
      flush: () => shared.flush(),
      flushDiagnostics: () => ({ prepared, shared: shared.flushDiagnostics() }),
      canGameAct: () => prepared && !commandPending && shared.canAct(),
      canExport: () => prepared && hasState && shared.loaded()
        && state.gifts.every(id => !game || !!game.giftStatus?.(id)),
      canAdoptGame: packet => shared.canAdopt(packet),
      confirmedGameRevision: () => shared.confirmedRevision(),
      adoptGame: packet => shared.adopt(packet),
      setCommandPending(value) { commandPending = value; render(); },
      setGame(owner) { game = owner; game.onChange(render); render(); },
      gazeDirection: () => game?.swivel?.() ?? null,
      giftArtworkVersion: () => `${prepared ? "shared" : "cached"}:${images.size}`,
      giftStateIcon(id, status) {
        if (!["ready", "active"].includes(status) && !(id === "owl-legacy" && status === "used")) return null;
        const appearance = giftAppearance(id, status);
        const image = id === "owl-legacy" ? images.get("owl-legacy:eyes")?.[game?.currentGaze() ?? "none"][appearance]
          : images.get(`${id}:${appearance}`);
        if (!image) return null;
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        canvas.getContext("2d").drawImage(image, 0, 0, 64, 64);
        return canvas;
      },
      canUpgradeHoot: () => hasState && state.gifts.includes("hoot-and-behold") && state.activations < 5,
      recordedActivations: () => state.activations,
      hasOwlLegacy: () => state.gifts.includes("owl-legacy"),
      legacyPieces: () => hasState ? legacyPieces(state) : 0,
      routeLegacyPointer(event) {
        const id = pointerCard(event, "hare-legacy");
        if (id === "hare-legacy") return false;
        open(id);
        return true;
      },
      onChange: listener => listeners.add(listener),
      recoverStartup,
      canReload: () => popup.hidden && (artError || !prepared
        || ["connection", "load-failed"].includes(shared.reloadBlocker()) || shared.canReload()),
      reloadBlocker: () => !prepared
        ? artError ? (popup.hidden ? "load-failed" : "editing") : "loading"
        : popup.hidden ? shared.reloadBlocker() : "editing",
    };
  }
  const api = { CARD_IDS, normalize, select, visible, legacyPieces, perspectiveNights, numberLayout, trackerPainter, attach };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CosmicHootPreview = api;
})(globalThis);
