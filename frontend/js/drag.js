// drag and drop engine for paper blocks. pointer events, works for touch and mouse.
// usage: const d = Drag.make({ tray, slots, onChange }); d.placement() -> {slotIndex: blockEl}

const Drag = {
  make({ tray, slots, onChange }) {
    const state = { float: null, src: null, startX: 0, startY: 0, moved: false };

    function blocks() {
      return [...tray.querySelectorAll(".block"), ...slots.flatMap(s => [...s.querySelectorAll(".block")])];
    }

    function slotOf(el) {
      return slots.find(s => s.contains(el)) || null;
    }

    function emptySlots() {
      return slots.filter(s => !s.querySelector(".block"));
    }

    function placeInSlot(block, slot) {
      slot.textContent = "";
      slot.appendChild(block);
      slot.classList.add("filled");
      slot.classList.remove("over");
    }

    function returnToTray(block) {
      const from = slotOf(block);
      tray.appendChild(block);
      if (from) unfill(from);
    }

    function unfill(slot) {
      slot.classList.remove("filled", "good", "bad");
      if (!slot.querySelector(".block")) slot.textContent = slot.dataset.placeholder || "";
    }

    function slotUnderPoint(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      return slots.find(s => s === el || s.contains(el)) || null;
    }

    function onDown(e) {
      const block = e.target.closest(".block");
      if (!block || state.float) return;
      e.preventDefault();
      state.src = block;
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.moved = false;

      const r = block.getBoundingClientRect();
      const float = block.cloneNode(true);
      float.classList.add("dragging");
      float.style.position = "fixed";
      float.style.left = r.left + "px";
      float.style.top = r.top + "px";
      float.style.width = r.width + "px";
      float.style.pointerEvents = "none";
      float.style.zIndex = 200;
      document.body.appendChild(float);
      state.float = float;
      state.dx = e.clientX - r.left;
      state.dy = e.clientY - r.top;
      block.classList.add("ghost");

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp, { once: true });
    }

    function onMove(e) {
      if (!state.float) return;
      if (Math.abs(e.clientX - state.startX) + Math.abs(e.clientY - state.startY) > 6) state.moved = true;
      state.float.style.left = (e.clientX - state.dx) + "px";
      state.float.style.top = (e.clientY - state.dy) + "px";
      const over = slotUnderPoint(e.clientX, e.clientY);
      slots.forEach(s => s.classList.toggle("over", s === over && !s.querySelector(".block")));
    }

    function onUp(e) {
      window.removeEventListener("pointermove", onMove);
      const block = state.src;
      const float = state.float;
      state.float = null;
      state.src = null;
      if (float) float.remove();
      if (!block) return;
      block.classList.remove("ghost");
      slots.forEach(s => s.classList.remove("over"));

      if (!state.moved) {
        // tap: in a slot -> back to tray. in the tray -> first empty slot.
        const inSlot = slotOf(block);
        if (inSlot) returnToTray(block);
        else {
          const empty = emptySlots()[0];
          if (empty) { const from = slotOf(block); placeInSlot(block, empty); if (from) unfill(from); }
        }
        onChange && onChange();
        return;
      }

      const target = slotUnderPoint(e.clientX, e.clientY);
      if (target) {
        const occupant = target.querySelector(".block");
        const from = slotOf(block);
        if (occupant && occupant !== block) returnToTray(occupant);
        if (occupant !== block) {
          placeInSlot(block, target);
          if (from && from !== target) unfill(from);
        }
      } else {
        returnToTray(block);
      }
      onChange && onChange();
    }

    tray.addEventListener("pointerdown", onDown);
    slots.forEach(s => s.addEventListener("pointerdown", onDown));

    return {
      placement() {
        const out = {};
        slots.forEach((s, i) => {
          const b = s.querySelector(".block");
          out[i] = b ? b.dataset.id : null;
        });
        return out;
      },
      reset() {
        blocks().forEach(b => tray.appendChild(b));
        slots.forEach(s => unfill(s));
      },
      full() {
        return slots.every(s => s.querySelector(".block"));
      },
    };
  },
};