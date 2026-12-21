export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.joyActive = false;
    this.joyId = null;

    this.camDeltaX = 0;
    this.camDeltaY = 0;
    this.camTouchId = null;
    this.camLastX = 0;
    this.camLastY = 0;
    this.mouseDragging = false;

    this.jumpQueued = false;
    this.interactQueued = false;
    this.sprint = false;
    this.abilityQueue = [];
    this.pauseQueued = false;
    this.bagQueued = false;

    this.sensitivity = 1.0;
    this.invertY = false;

    this.joyZone = document.getElementById('joystick-zone');
    this.joyBase = document.getElementById('joystick-base');
    this.joyKnob = document.getElementById('joystick-knob');

    this.bindEvents();
  }

  isTouchDevice() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  applyTouchMode(mode) {
    const tc = document.getElementById('touch-controls');
    const bar = document.getElementById('ability-bar');
    if (!tc || !bar) return;
    const showTouch = mode === 'on' || (mode === 'auto' && this.isTouchDevice());
    tc.classList.toggle('hidden', !showTouch);
    bar.classList.toggle('hidden-on-touch', showTouch);
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) {
        if (e.code === 'Space') this.jumpQueued = true;
        if (e.code === 'KeyE') this.interactQueued = true;
        if (e.code === 'Digit1' || e.code === 'KeyF') this.abilityQueue.push('bolt');
        if (e.code === 'Digit2') this.abilityQueue.push('dash');
        if (e.code === 'Digit3') this.abilityQueue.push('shield');
        if (e.code === 'Digit4') this.abilityQueue.push('burst');
        if (e.code === 'Digit5' || e.code === 'KeyR') this.abilityQueue.push('sense');
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          this.sprint = true;
        }
        if (e.code === 'Escape' || e.code === 'KeyP') this.pauseQueued = true;
        if (e.code === 'KeyI' || e.code === 'Tab' || e.code === 'KeyB') this.bagQueued = true;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.sprint = false;
      }
    });

    // Desktop mouse drag to orbit camera + quick left click to cast Star Bolt
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0 || e.button === 2) {
        this.mouseDragging = true;
        this.camLastX = e.clientX;
        this.camLastY = e.clientY;
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (this.mouseDragging) {
        this.camDeltaX += (e.clientX - this.camLastX) * 0.0065 * this.sensitivity;
        this.camDeltaY += (e.clientY - this.camLastY) * 0.005 * this.sensitivity * (this.invertY ? -1 : 1);
        this.camLastX = e.clientX;
        this.camLastY = e.clientY;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (this.mouseDragging && e.button === 0) {
        const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
        const elapsed = performance.now() - downTime;
        if (dist < 6 && elapsed < 260) {
          this.abilityQueue.push('bolt');
        }
      }
      this.mouseDragging = false;
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Mobile right-side touch camera orbit
    this.canvas.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX > window.innerWidth * 0.3 && this.camTouchId === null) {
          this.camTouchId = t.identifier;
          this.camLastX = t.clientX;
          this.camLastY = t.clientY;
        }
      }
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.camTouchId) {
          this.camDeltaX += (t.clientX - this.camLastX) * 0.009 * this.sensitivity;
          this.camDeltaY += (t.clientY - this.camLastY) * 0.007 * this.sensitivity * (this.invertY ? -1 : 1);
          this.camLastX = t.clientX;
          this.camLastY = t.clientY;
        }
      }
    }, { passive: true });

    const endCamTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.camTouchId) this.camTouchId = null;
      }
    };
    this.canvas.addEventListener('touchend', endCamTouch, { passive: true });
    this.canvas.addEventListener('touchcancel', endCamTouch, { passive: true });

    // Mobile virtual joystick
    if (this.joyZone) {
      const updateJoy = (clientX, clientY) => {
        const rect = this.joyBase.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.42;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > maxR) {
          dx = (dx / len) * maxR;
          dy = (dy / len) * maxR;
        }
        this.joyKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        this.joyX = dx / maxR;
        this.joyY = -dy / maxR;
      };

      const resetJoy = () => {
        this.joyActive = false;
        this.joyId = null;
        this.joyX = 0;
        this.joyY = 0;
        this.joyKnob.style.transform = 'translate(-50%, -50%)';
      };

      this.joyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (this.joyId !== null) return;
        const t = e.changedTouches[0];
        this.joyId = t.identifier;
        this.joyActive = true;
        updateJoy(t.clientX, t.clientY);
      }, { passive: false });

      this.joyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyId) {
            updateJoy(t.clientX, t.clientY);
          }
        }
      }, { passive: false });

      this.joyZone.addEventListener('touchend', (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyId) resetJoy();
        }
      }, { passive: true });
      this.joyZone.addEventListener('touchcancel', resetJoy, { passive: true });
    }

    // Bind touch action buttons
    const bindBtn = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        fn();
      }, { passive: false });
      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (e.detail > 0) fn();
      });
    };

    bindBtn('touch-jump', () => { this.jumpQueued = true; });
    bindBtn('touch-bolt', () => { this.abilityQueue.push('bolt'); });
    bindBtn('touch-dash', () => { this.abilityQueue.push('dash'); });
    bindBtn('touch-shield', () => { this.abilityQueue.push('shield'); });
    bindBtn('touch-burst', () => { this.abilityQueue.push('burst'); });
    bindBtn('touch-sense', () => { this.abilityQueue.push('sense'); });
    bindBtn('touch-interact', () => { this.interactQueued = true; });

    // Desktop ability bar clicks
    document.querySelectorAll('.ability-slot').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const ab = btn.dataset.ability;
        if (ab) this.abilityQueue.push(ab);
      });
    });

    // Center interact prompt click
    const promptBtn = document.getElementById('btn-interact-prompt');
    if (promptBtn) {
      promptBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.interactQueued = true;
      });
    }
  }

  sampleMove() {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky -= 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      this.moveX = kx / len;
      this.moveY = ky / len;
    } else if (this.joyActive) {
      this.moveX = this.joyX;
      this.moveY = this.joyY;
    } else {
      this.moveX = 0;
      this.moveY = 0;
    }
    return { x: this.moveX, y: this.moveY, sprint: this.sprint || Math.hypot(this.joyX, this.joyY) > 0.85 };
  }

  consumeCamDelta() {
    const dx = this.camDeltaX;
    const dy = this.camDeltaY;
    this.camDeltaX = 0;
    this.camDeltaY = 0;
    return { dx, dy };
  }

  consumeJump() {
    const q = this.jumpQueued;
    this.jumpQueued = false;
    return q;
  }

  consumeInteract() {
    const q = this.interactQueued;
    this.interactQueued = false;
    return q;
  }

  consumeAbility() {
    return this.abilityQueue.shift() || null;
  }

  consumePause() {
    const q = this.pauseQueued;
    this.pauseQueued = false;
    return q;
  }

  consumeBag() {
    const q = this.bagQueued;
    this.bagQueued = false;
    return q;
  }

  clearQueues() {
    this.jumpQueued = false;
    this.interactQueued = false;
    this.abilityQueue.length = 0;
    this.pauseQueued = false;
    this.bagQueued = false;
  }
}
