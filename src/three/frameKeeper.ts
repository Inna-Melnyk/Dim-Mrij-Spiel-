/**
 * Keeps the picture at 60 frames a second.
 *
 * It watches how far apart frames really come on this device. When they lag for a while it draws a little less sharp,
 * and at the very end without contact shadows; when there is time to spare again it goes back. A step that did not
 * help (a tablet in Low Power Mode shows 30 pictures whatever is drawn) is taken back.
 */
export interface Quality {
  /** Part of the usual sharpness */
  sharp: number;
  /** Contact shadows in corners and under things */
  shade: boolean;
}

export const STEPS: Quality[] = [
  { sharp: 1, shade: true },
  { sharp: 0.87, shade: true },
  { sharp: 0.75, shade: true },
  { sharp: 0.67, shade: true },
  { sharp: 0.67, shade: false },
];

/** Frames in one look at the pace */
const LOOK = 60;
/** Slower than this on average means frames are being missed (60 a second is 16.7) */
const LAG_MS = 18.2;
const SMOOTH_MS = 17.2;

export class FrameKeeper {
  step = 0;
  private sum = 0;
  private n = 0;
  private laggy = 0;
  private smooth = 0;
  /** Pace before the last step down, to see whether it helped */
  private before = 0;
  private holdUntil = 0;
  private hold = 90_000;
  /** Smooth looks needed before trying a sharper picture; grows when the try fails */
  private patience = 15;
  private raisedAt = -Infinity;

  get quality(): Quality {
    return STEPS[this.step];
  }

  /** Forget what was measured: the scene has just been rebuilt or the app was in the background */
  reset() {
    this.sum = this.n = this.laggy = this.smooth = 0;
  }

  /** `gap`: ms since the last frame. Returns true when the quality has changed */
  frame(gap: number, now: number): boolean {
    // A pause (the app was hidden, a house was loading) says nothing about drawing
    if (gap > 120) {
      this.reset();
      return false;
    }
    this.sum += gap;
    if (++this.n < LOOK) return false;
    const pace = this.sum / this.n;
    this.sum = this.n = 0;

    if (this.before > 0) {
      const was = this.before;
      this.before = 0;
      if (pace > LAG_MS && pace > was * 0.93) {
        // Not the drawing: give the sharpness back and leave it for a good while
        this.step--;
        this.holdUntil = now + this.hold;
        this.hold = Math.min(1_800_000, this.hold * 2);
        this.reset();
        return true;
      }
    }
    if (pace > LAG_MS) {
      this.smooth = 0;
      this.laggy++;
      if (this.laggy < 2 || now < this.holdUntil || this.step === STEPS.length - 1) return false;
      if (now - this.raisedAt < 20_000) this.patience = Math.min(240, this.patience * 2);
      this.laggy = 0;
      this.before = pace;
      this.step++;
      return true;
    }
    this.laggy = 0;
    if (pace < SMOOTH_MS && this.step > 0 && ++this.smooth >= this.patience) {
      this.smooth = 0;
      this.step--;
      this.raisedAt = now;
      return true;
    }
    return false;
  }
}
