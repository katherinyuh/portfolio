// Paints a carousel card onto a canvas - its background, its picture (or the frame its recording is on), and on the
// intro card the rays, the wash over them and the text - so the bend can draw the card in WebGL. Everything is read
// back from the card on the page, so the copy matches it, dark mode included.

const logos = new Map<string, HTMLImageElement>();
// The intro card's text never changes, so it's laid out and drawn once per size, then laid over each fresh picture
// of the rays.
const textLayers = new WeakMap<HTMLElement, HTMLCanvasElement>();

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
const maskUrl = (el: Element) => getComputedStyle(el).maskImage.match(/url\("?(.*?)"?\)/)?.[1];

/** Waits for what a card needs before it can be painted: its fonts, its picture and any masked logo. */
export async function prepareCard(card: HTMLElement) {
  await document.fonts.ready;
  await Promise.all(
    [...card.querySelectorAll("img")].map((img) => img.decode().catch(() => {}))
  );
  await Promise.all(
    [...card.querySelectorAll<HTMLElement>("[role=img]")].map(async (el) => {
      const url = maskUrl(el);
      if (url && !logos.has(url)) logos.set(url, await loadImage(url));
    })
  );
}

/** Paints `card` onto `canvas` (made if not given) at `scale` canvas pixels per CSS pixel. */
export function paintCard(card: HTMLElement, scale: number, canvas = document.createElement("canvas")) {
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  paintBackground(ctx, getComputedStyle(card), 0, 0, width, height);

  const rays = card.querySelector("canvas");
  if (rays) {
    ctx.drawImage(rays, 0, 0, width, height);
    const wash = rays.nextElementSibling;
    if (wash) {
      ctx.fillStyle = getComputedStyle(wash).backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }
    let text = textLayers.get(card);
    if (!text || text.width !== canvas.width || text.height !== canvas.height) {
      text = document.createElement("canvas");
      text.width = canvas.width;
      text.height = canvas.height;
      const t = text.getContext("2d")!;
      t.setTransform(scale, 0, 0, scale, 0, 0);
      paintText(t, card);
      textLayers.set(card, text);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(text, 0, 0);
    return canvas;
  }
  // The recording when it's playing, otherwise the still under it.
  const video = card.querySelector("video");
  const img = card.querySelector("img");
  const media = video && video.readyState >= 2 ? video : img;
  const frame = img?.parentElement;
  if (!media || !frame) return canvas;
  const box = offsetIn(frame, card);
  if (media === video) {
    // The recording sits on its own copy of the card's background.
    paintBackground(ctx, getComputedStyle(video.parentElement!), box.x, box.y, box.width, box.height);
  }
  paintFitted(ctx, media, box);
  return canvas;
}

/** Where `el` sits inside `card`, in CSS pixels - from layout offsets, so the card's own transform doesn't count. */
function offsetIn(el: HTMLElement, card: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = el; node && node !== card; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y, width: el.offsetWidth, height: el.offsetHeight };
}

/** A background colour, then any linear gradient over it (the cards use plain two-colour ones). */
function paintBackground(ctx: CanvasRenderingContext2D, style: CSSStyleDeclaration, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = style.backgroundColor;
  ctx.fillRect(x, y, w, h);
  const match = style.backgroundImage.match(/linear-gradient\((\d+)deg,\s*(rgba?\([^)]*\))[^,]*,\s*(rgba?\([^)]*\))/);
  if (!match) return;
  // CSS measures the angle clockwise from "to top", over a line long enough to reach the corners.
  const angle = (Number(match[1]) * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const gradient = ctx.createLinearGradient(cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half);
  gradient.addColorStop(0, match[2]);
  gradient.addColorStop(1, match[3]);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, w, h);
}

/** A picture or video frame in its box, fitted the way its CSS object-fit and object-position say. */
function paintFitted(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  box: { x: number; y: number; width: number; height: number }
) {
  const naturalWidth = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const naturalHeight = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (!naturalWidth || !naturalHeight) return;
  const style = getComputedStyle(media);
  const fit = style.objectFit === "cover" ? Math.max : Math.min;
  const size = fit(box.width / naturalWidth, box.height / naturalHeight);
  const w = naturalWidth * size;
  const h = naturalHeight * size;
  const [px, py] = style.objectPosition.split(" ").map((p) => (p.endsWith("%") ? parseFloat(p) / 100 : 0.5));
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.clip();
  ctx.drawImage(media, box.x + (box.width - w) * px, box.y + (box.height - h) * (py ?? 0.5), w, h);
  ctx.restore();
}

/** The intro card's lines of text and its logo, where the page has them. */
function paintText(ctx: CanvasRenderingContext2D, card: HTMLElement) {
  // Text goes line by line, where the page wrapped it.
  const origin = card.getBoundingClientRect();
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? "";
    const style = getComputedStyle(node.parentElement!);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.letterSpacing = style.letterSpacing === "normal" ? "0px" : style.letterSpacing;
    ctx.fillStyle = style.color;
    ctx.textBaseline = "alphabetic";
    const lines: { text: string; x: number; top: number }[] = [];
    for (const word of text.matchAll(/\S+\s*/g)) {
      const range = document.createRange();
      range.setStart(node, word.index!);
      range.setEnd(node, word.index! + word[0].trimEnd().length);
      const rect = range.getClientRects()[0];
      if (!rect) continue;
      const line = lines[lines.length - 1];
      if (line && Math.abs(line.top - rect.top) < 2) line.text += word[0];
      else lines.push({ text: word[0], x: rect.left - origin.left, top: rect.top - origin.top });
    }
    lines.forEach((line) => {
      // A text box's top sits the font's ascent above its baseline.
      const ascent = ctx.measureText(line.text).fontBoundingBoxAscent;
      ctx.fillText(line.text.trimEnd(), line.x, line.top + ascent);
    });
  }

  // Masked logos: the logo's shape filled with the element's colour.
  card.querySelectorAll<HTMLElement>("[role=img]").forEach((el) => {
    const logo = logos.get(maskUrl(el) ?? "");
    if (!logo) return;
    const rect = el.getBoundingClientRect();
    const tint = document.createElement("canvas");
    tint.width = Math.ceil(rect.width * 2);
    tint.height = Math.ceil(rect.height * 2);
    const t = tint.getContext("2d")!;
    t.drawImage(logo, 0, 0, tint.width, tint.height);
    t.globalCompositeOperation = "source-in";
    t.fillStyle = getComputedStyle(el).backgroundColor;
    t.fillRect(0, 0, tint.width, tint.height);
    ctx.drawImage(tint, rect.left - origin.left, rect.top - origin.top, rect.width, rect.height);
  });
}
