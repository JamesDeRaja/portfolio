export type DrawTimings = { instanced: number; separate: number };

const WIDTH = 1200;
const HEIGHT = 630;
/** The dark theme's background, as WebGL colour channels. */
export const CARD_PAPER: [number, number, number] = [23 / 255, 16 / 255, 31 / 255];

/** "2.4× faster", or a plain statement when the device shows no real difference. */
export function describeTimings({ instanced, separate }: DrawTimings): string {
  const ratio = separate / instanced;
  return ratio >= 1.1 ? `${ratio.toFixed(1)}× faster` : "about the same speed";
}

/** A 1200×630 picture of the visitor's own scene with their measured result. */
export async function createResultCard(scene: HTMLCanvasElement, timings: DrawTimings): Promise<File | null> {
  const card = document.createElement("canvas");
  card.width = WIDTH;
  card.height = HEIGHT;
  const context = card.getContext("2d");
  if (!context) return null;
  // Copy the scene first: WebGL clears its canvas once this task ends.
  const cropWidth = Math.min(scene.width, (scene.height * WIDTH) / HEIGHT);
  const cropHeight = (cropWidth * HEIGHT) / WIDTH;
  context.drawImage(
    scene,
    (scene.width - cropWidth) / 2,
    Math.min(scene.height - cropHeight, scene.height * 0.44),
    cropWidth,
    cropHeight,
    0,
    0,
    WIDTH,
    HEIGHT,
  );
  const shade = context.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgb(23 16 31)");
  shade.addColorStop(0.42, "rgb(23 16 31 / .94)");
  shade.addColorStop(0.62, "rgb(23 16 31 / 0)");
  context.fillStyle = shade;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const font = (size: number, weight = 700) => `${weight} ${size}px Archivo, Arial, sans-serif`;
  context.fillStyle = "#b9adc6";
  context.font = font(30, 600);
  context.fillText("10,000 blocks, drawn live on my device", 64, 92);
  context.fillStyle = "#f6f1fb";
  context.font = font(104, 850);
  context.fillText(describeTimings(timings), 58, 206, WIDTH - 120);
  context.font = font(34, 600);
  context.fillText(
    `${timings.instanced.toFixed(1)} ms in one draw call. ${timings.separate.toFixed(1)} ms in 10,000.`,
    64,
    272,
  );
  context.fillStyle = "#17101f";
  context.fillRect(0, HEIGHT - 72, WIDTH, 72);
  context.fillStyle = "#ffb938";
  context.font = font(30, 700);
  context.fillText("Try yours at jamesderaja.com", 64, HEIGHT - 26);
  const blob = await new Promise<Blob | null>((resolve) => card.toBlob(resolve, "image/png"));
  return blob && new File([blob], "10000-blocks.png", { type: "image/png" });
}
