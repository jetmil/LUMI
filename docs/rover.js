// Virtual tracks only. Velocities are fractions of full speed, time is in ms.
export const LEASE = 250;
export const CONTROL = Object.freeze({
  forward: [.75, .75], left: [-.48, .48], right: [.48, -.48],
  reverse: [-.5, -.5], stop: [0, 0]
});
export class Rover {
  constructor() {
    this.x = 0; this.y = 0; this.angle = 0;
    this.left = this.right = this.expiry = 0;
    this.seq = -1;
  }
  accept(packet, now) {
    const {seq, left, right, ttl} = packet ?? {};
    if (!Number.isSafeInteger(seq) || seq <= this.seq ||
        ![left,right,ttl,now].every(Number.isFinite) ||
        Math.max(Math.abs(left),Math.abs(right)) > 1 || ttl <= 0 || ttl > LEASE) {
      this.stop();
      return false;
    }
    this.seq = seq;
    this.left = left;
    this.right = right;
    this.expiry = now + ttl;
    return true;
  }
  stop() { this.left = this.right = this.expiry = 0; }
  step(now, dt) {
    if (!Number.isFinite(now) || !Number.isFinite(dt) || now >= this.expiry || dt < 0 || dt > .1) {
      this.stop();
      return;
    }
    const turn = (this.left-this.right)*dt*2.7;
    const distance = (this.left+this.right)*dt*34;
    const x = this.x + Math.sin(this.angle+turn/2)*distance;
    const y = this.y - Math.cos(this.angle+turn/2)*distance;
    this.angle += turn;
    if (Math.abs(x)>108 || Math.abs(y)>52) this.stop();
    else { this.x=x; this.y=y; }
  }
}

export function follow(face, age) {
  if (!Number.isFinite(age) || age < 0 || age > LEASE || !Number.isFinite(face?.x)) return [0,0];
  const yaw = Math.abs(face.x) < .09 ? 0 : Math.min(.55,Math.max(-.55,face.x*.8));
  return yaw ? [yaw,-yaw] : [0,0];
}
