/** Films a canvas into a short video that phones can post anywhere. */
const TYPES = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"];

export const clipType = () =>
  typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)
    ? null
    : (TYPES.find((type) => MediaRecorder.isTypeSupported(type)) ?? null);

export interface Clip {
  /** Copies the canvas as it looks now; call it after each frame is drawn. */
  frame: () => void;
  finish: () => Promise<File>;
  cancel: () => void;
}

export function startClip(source: HTMLCanvasElement, name: string, caption: [string, string]): Clip | null {
  const type = clipType();
  if (!type) return null;
  const upright = source.height > source.width;
  const width = upright ? 720 : 1280;
  const height = Math.round((width * source.height) / source.width / 2) * 2;
  const film = document.createElement("canvas");
  film.width = width;
  film.height = height;
  const context = film.getContext("2d", { alpha: false });
  if (!context) return null;
  const recorder = new MediaRecorder(film.captureStream(30), { mimeType: type, videoBitsPerSecond: 6_500_000 });
  const parts: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size) parts.push(event.data);
  });
  const size = upright ? 44 : 40;
  const frame = () => {
    context.drawImage(source, 0, 0, width, height);
    context.textAlign = "center";
    context.fillStyle = "#f6f0fa";
    context.font = `750 ${size}px Archivo, Arial, sans-serif`;
    context.fillText(caption[0], width / 2, height - size * (upright ? 4.2 : 2.6));
    context.fillStyle = "#ffb938";
    context.fillText(caption[1], width / 2, height - size * (upright ? 2.8 : 1.3));
  };
  frame();
  recorder.start(250);
  return {
    frame,
    finish: () =>
      new Promise((resolve, reject) => {
        recorder.addEventListener("error", () => reject(new Error("The video could not be made")));
        recorder.addEventListener("stop", () => {
          const kind = type.split(";")[0];
          resolve(new File(parts, `${name}.${kind === "video/mp4" ? "mp4" : "webm"}`, { type: kind }));
        });
        recorder.stop();
      }),
    cancel: () => {
      if (recorder.state !== "inactive") recorder.stop();
    },
  };
}
