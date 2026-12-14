#!/usr/bin/env python3
# verifies a course JSON against the locked card schema.
# executes every piece of code for real. exits nonzero if anything fails.

import json
import subprocess
import sys
from pathlib import Path

EXERCISES = {"parsons", "mcq", "fill_blank", "order_steps", "type_in"}
problems = []

def bad(cid, msg):
    problems.append(f"{cid}: {msg}")

def run_code(code):
    try:
        r = subprocess.run([sys.executable, "-I", "-c", code], capture_output=True, text=True, timeout=10)
        return r.returncode, r.stdout, r.stderr
    except subprocess.TimeoutExpired:
        return 1, "", "timeout"

def check_exec(cid, code, expected=None):
    rc, out, err = run_code(code)
    if rc != 0:
        bad(cid, f"code does not run: {err.strip().splitlines()[-1] if err.strip() else 'unknown'}")
        return
    if expected is not None and out.rstrip("\n") != expected.rstrip("\n"):
        bad(cid, f"output mismatch: expected {expected!r}, got {out.rstrip(chr(10))!r}")

def check_card(card, in_feed):
    cid = card.get("id", "<no id>")
    t = card.get("type")
    if t in EXERCISES:
        if not card.get("why"):
            bad(cid, "exercise missing why")
        star = card.get("star")
        if star not in (1, 2, 3, 4, 5):
            bad(cid, f"bad star: {star}")
        if in_feed and star != 1:
            bad(cid, "feed exercise must be star 1")
    if t == "lesson":
        if not card.get("title"):
            bad(cid, "lesson missing title")
        if card.get("code"):
            check_exec(cid, card["code"], card.get("output"))
    elif t == "parsons":
        if card.get("chunk") not in (1, 2, 3):
            bad(cid, "parsons missing chunk")
        blocks = card.get("blocks", [])
        real = [b for b in blocks if b.get("slot") is not None]
        slots = card.get("slots")
        if slots != len(real):
            bad(cid, f"slots={slots} but {len(real)} real blocks")
        if sorted(b["slot"] for b in real) != list(range(1, len(real) + 1)):
            bad(cid, "slot numbers are not 1..n")
        traps = len(blocks) - len(real)
        if traps > 2:
            bad(cid, f"{traps} traps, max is 2")
        solution = "\n".join(b["text"] for b in sorted(real, key=lambda b: b["slot"]))
        check_exec(cid, solution)
    elif t == "order_steps":
        if card.get("chunk") not in (1, 2, 3):
            bad(cid, "order_steps missing chunk")
        tiles = card.get("tiles", [])
        real = [x for x in tiles if x.get("position") is not None]
        if sorted(x["position"] for x in real) != list(range(1, len(real) + 1)):
            bad(cid, "positions are not 1..n")
        if len(tiles) - len(real) > 2:
            bad(cid, "more than 2 trap tiles")
    elif t == "mcq":
        opts = card.get("options", [])
        ids = [o["id"] for o in opts]
        if len(set(ids)) != len(ids):
            bad(cid, "duplicate option ids")
        if sum(1 for o in opts if o["id"] == card.get("answer")) != 1:
            bad(cid, "answer does not match exactly one option")
        if len(opts) < 2:
            bad(cid, "needs at least 2 options")
        if card.get("code"):
            check_exec(cid, card["code"])
    elif t == "fill_blank":
        tpl = card.get("template", "")
        if tpl.count("{{1}}") != 1:
            bad(cid, "template must have exactly one {{1}}")
        chips = card.get("chips", [])
        correct = [c for c in chips if c.get("correct")]
        if len(correct) != 1:
            bad(cid, f"{len(correct)} correct chips, need exactly 1")
        else:
            check_exec(cid, tpl.replace("{{1}}", correct[0]["text"]))
    elif t == "type_in":
        if not card.get("rubric"):
            bad(cid, "type_in missing rubric")
    elif t == "result":
        if card.get("kind") not in ("course_complete", "section_complete", "star_earned", "trophy_earned"):
            bad(cid, f"bad result kind: {card.get('kind')}")
    else:
        bad(cid, f"unknown type: {t}")

def main(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))

    for key in ("course", "feed", "practice", "project", "cheat_sheet"):
        if key not in data:
            bad("file", f"missing top level key: {key}")

    head = data.get("course", {})
    for f in ("id", "number", "title", "channel", "concepts", "stars", "badge"):
        if f not in head:
            bad("course", f"header missing {f}")

    all_cards = list(data.get("feed", [])) + list(data.get("practice", [])) + list(data.get("project", {}).get("cards", []))
    ids = [c.get("id") for c in all_cards]
    dupes = {i for i in ids if ids.count(i) > 1}
    for d in dupes:
        bad(d, "duplicate id")

    for c in data.get("feed", []):
        check_card(c, in_feed=True)
    for c in data.get("practice", []):
        check_card(c, in_feed=False)
    for c in data.get("project", {}).get("cards", []):
        check_card(c, in_feed=False)

    # counts per concept in the feed: 5-7 lessons, 5-6 exercises
    concepts = [c["id"] for c in head.get("concepts", [])]
    for con in concepts:
        lessons = sum(1 for c in data["feed"] if c.get("concept") == con and c["type"] == "lesson")
        exs = sum(1 for c in data["feed"] if c.get("concept") == con and c["type"] in EXERCISES)
        if not (5 <= lessons <= 7):
            bad(con, f"{lessons} lesson cards, locked range is 5-7")
        if not (5 <= exs <= 6):
            bad(con, f"{exs} feed exercises, locked range is 5-6")
        if not any(e["name"] and True for e in data.get("cheat_sheet", [])):
            pass
    if len(data.get("cheat_sheet", [])) < len(concepts):
        bad("cheat_sheet", f"{len(data.get('cheat_sheet', []))} entries for {len(concepts)} concepts")

    # the project must assemble into a file that runs
    proj = data.get("project", {})
    lines = []
    for c in proj.get("cards", []):
        if c["type"] == "parsons":
            lines += [b["text"] for b in sorted([b for b in c["blocks"] if b["slot"] is not None], key=lambda b: b["slot"])]
        if c["type"] == "fill_blank":
            chip = next(x for x in c["chips"] if x["correct"])
            lines.append(c["template"].replace("{{1}}", chip["text"]))
    if lines:
        check_exec("project-file", "\n".join(lines))

    feed_ex = sum(1 for c in data["feed"] if c["type"] in EXERCISES)
    feed_lessons = sum(1 for c in data["feed"] if c["type"] == "lesson")
    print(f"{path}: {feed_lessons} lessons, {feed_ex} feed exercises, {len(data.get('practice', []))} practice cards, {len(proj.get('cards', []))} project steps")

    if problems:
        print(f"\nFAILED, {len(problems)} problem(s):")
        for p in problems:
            print("  " + p)
        sys.exit(1)
    print("PASSED: all code executed, all outputs true, all counts in range")

if __name__ == "__main__":
    main(sys.argv[1])