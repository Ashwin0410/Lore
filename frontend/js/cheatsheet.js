// cheat sheet overlay, pixel-matched to the Cheat-Python2 / Cheat-Numbers1 artboards

const Cheatsheet = {
  mathChannels: ["numbers", "algebra", "derivatives", "linear algebra", "graphs", "vectors", "matrices", "probability", "statistics"],

  show(course) {
    const head = course.course;
    const entries = course.cheat_sheet || [];
    const accent = head.channel.color;
    const isMath = this.mathChannels.includes((head.channel.name || "").toLowerCase());

    const rows = entries.map((e, i) => {
      const formChip = `<span style="align-self:flex-start;background:#F4F0E8;color:#6B655A;font-family:${isMath ? "Georgia, serif" : "var(--font-code)"};font-size:10.5px;padding:2px 8px;border-radius:7px">${Store.esc(e.form)}</span>`;
      const exChip = isMath
        ? `<span style="align-self:flex-start;background:#FDEFE9;color:#7A3A26;font-family:Georgia, serif;font-size:11px;padding:3px 8px;border-radius:7px">${Store.esc(e.example)}</span>`
        : `<span style="align-self:flex-start;background:#221F1A;font-family:var(--font-code);font-size:11px;padding:3px 8px;border-radius:7px">${Store.hl(e.example)}</span>`;
      return `<div style="display:flex;gap:10px;align-items:center;${i > 0 ? "border-top:1px solid #F0EBE1;padding-top:7px" : ""}">
        <div style="width:138px;flex-shrink:0;display:flex;flex-direction:column;gap:1px">
          <span style="font-weight:800;font-size:12.5px">${Store.esc(e.name)}</span>
          <span style="font-size:10.5px;color:#5C564D;line-height:1.35">${Store.esc(e.explain)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:3px;flex-grow:1;min-width:0">${formChip}${exChip}</div>
      </div>`;
    }).join("");

    const overlay = document.getElementById("overlay");
    const wrap = document.createElement("div");
    wrap.style.cssText = "position:absolute;inset:0;background:rgba(38,35,30,0.45);display:flex;align-items:center;justify-content:center;padding:10px;overflow:auto";
    wrap.innerHTML = `<div class="sheet-card" style="width:100%;max-width:390px;background:#FFFDF9;border-radius:18px;display:flex;flex-direction:column;padding:20px 20px 14px 20px;max-height:96%;overflow:auto">
      <div style="display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:2px solid ${accent}">
        ${Store.mascot(head.channel, 46)}
        <div style="display:flex;flex-direction:column">
          <span style="font-size:10.5px;font-weight:800;letter-spacing:1.2px;color:${accent}">CHEAT SHEET</span>
          <span style="font-family:var(--font-head);font-weight:700;font-size:20px">${Store.esc(head.title)}</span>
        </div>
        <button class="sheet-close" style="margin-left:auto;color:var(--gray-2);font-weight:800;font-size:15px">close</button>
      </div>
      <div style="flex-grow:1;display:flex;flex-direction:column;gap:7px;padding:10px 0">${rows}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:2px solid ${accent}">
        <span style="font-size:10.5px;font-weight:700;color:#A39B8C">Lore · make every scroll count</span>
        <button class="sheet-save" style="display:flex;align-items:center;gap:5px;min-height:0;padding:0">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>
          <span style="font-size:10.5px;font-weight:800;color:${accent}">save as image</span>
        </button>
      </div>
    </div>`;
    overlay.appendChild(wrap);
    Store.log("cheatsheet_opened", { course: head.id });

    wrap.querySelector(".sheet-close").onclick = () => wrap.remove();
    wrap.onclick = (e) => { if (e.target === wrap) wrap.remove(); };
    wrap.querySelector(".sheet-save").onclick = () => this.saveImage(wrap.querySelector(".sheet-card"), head, wrap);
  },

  // render the sheet DOM into a png via svg foreignObject
  async saveImage(node, head, wrap) {
    try {
      const w = node.offsetWidth, h = node.offsetHeight;
      const clone = node.cloneNode(true);
      const btns = clone.querySelectorAll("button");
      btns.forEach(b => b.remove());
      clone.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
      clone.style.fontFamily = "'Nunito', sans-serif";
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">
        <foreignObject width="${w}" height="${h}">${new XMLSerializer().serializeToString(clone)}</foreignObject></svg>`;
      const img = new Image();
      const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
      const canvas = document.createElement("canvas");
      canvas.width = w * 2; canvas.height = h * 2;
      const g = canvas.getContext("2d");
      g.fillStyle = "#FFFDF9"; g.fillRect(0, 0, canvas.width, canvas.height);
      g.drawImage(img, 0, 0, canvas.width, canvas.height);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = head.title.replace(/[^A-Za-z0-9 ]/g, "") + " cheat sheet.png";
      a.click();
      Store.log("cheatsheet_saved", { course: head.id });
    } catch (e) {
      const btn = wrap.querySelector(".sheet-save span:last-child");
      if (btn) btn.textContent = "screenshot works best here";
    }
  },
};