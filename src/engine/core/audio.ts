// A tiny synth: each spike is a soft pentatonic tick. Off until the visitor asks.
const NOTES = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33]

export class Synth {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private last = 0
  enabled = false

  toggle(on: boolean) {
    this.enabled = on
    if (!on) {
      void this.ctx?.suspend()
      return
    }
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.out = this.ctx.createGain()
        this.out.gain.value = 0.5
        this.out.connect(this.ctx.destination)
      }
      void this.ctx.resume()
      this.tick(1, true)
    } catch {
      this.enabled = false
    }
  }

  tick(power: number, force = false) {
    if (!this.enabled || !this.ctx || !this.out) return
    const now = this.ctx.currentTime
    if (!force && now - this.last < 0.07) return
    this.last = now
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = NOTES[Math.floor(Math.random() * NOTES.length)] * (power > 0.8 ? 1 : 2)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.05 * Math.min(power, 1) + 0.008, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34)
    osc.connect(gain).connect(this.out)
    osc.start(now)
    osc.stop(now + 0.36)
  }
}
