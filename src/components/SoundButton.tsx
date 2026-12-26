import { Volume2, VolumeX } from "lucide-react";
import { toggleSound, useSoundOn } from "../utils/feedback";

/** Turns the sounds on or off for the whole page. */
export default function SoundButton() {
  const on = useSoundOn();
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button type="button" className="opening-sound" onClick={toggleSound} aria-label="Sound" aria-pressed={on}>
      <Icon size={19} aria-hidden="true" />
    </button>
  );
}
