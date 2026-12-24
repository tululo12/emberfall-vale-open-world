// Emberfall Vale v2 — play: walk the vista, board the skiff, follow the
// golden route, light five beacons. Shot modes freeze a deterministic
// frame so the screenshots are exactly what the game shows.
(function boot() {
  const canvas = document.getElementById("vale");
  const ctx = canvas.getContext("2d");
  const st = EV.newState();
  const keys = {};
  let last = performance.now();

  const shot = new URLSearchParams(location.search).get("shot");
  if (shot === "cover") { st.mode = "cover"; st.time = 4.2; st.beacons = 2; st.shards = 7; }
  if (shot === "route") { st.mode = "route"; st.time = 6.8; st.beacons = 4; st.shards = 23; st.aboard = true; }
  if (shot === "map") { st.mode = "map"; st.time = 3.1; st.beacons = 3; st.shards = 18; }
  if (shot === "victory") {
    st.mode = "victory"; st.time = 9.4; st.beacons = 5; st.shards = 34; st.won = true;
  }
  const frozen = Boolean(shot);

  function say(msg) {
    st.message = msg;
    st.messageUntil = st.time + 3.2;
  }

  function lightNextBeacon() {
    if (st.beacons >= 5) return;
    st.beacons += 1;
    const d = EV.DISTRICTS[st.beacons - 1];
    if (st.beacons >= 5) {
      st.won = true;
      st.mode = "victory";
      say("The fifth beacon flares — the valley is lit!");
    } else {
      say(d.beacon + " lit! Next: " + EV.DISTRICTS[st.beacons].task.toLowerCase() + ".");
    }
  }

  function collectNearShards() {
    for (const sh of EV.SHARDS) {
      if (!sh.got && Math.abs(sh.t * 5200 - st.cam) < 46) {
        sh.got = true;
        st.shards += 1;
        if (st.shards % 10 === 0) say(st.shards + " sun shards gathered.");
      }
    }
  }

  function update(dt) {
    if (frozen) return;
    st.time += dt;
    if (st.mode === "cover") st.mode = "play";
    const hurry = keys.Shift ? 1.9 : 1;
    const speed = (st.aboard ? 640 : 300) * hurry;
    let dx = 0;
    if (keys.ArrowLeft || keys.KeyA) dx -= 1;
    if (keys.ArrowRight || keys.KeyD) dx += 1;
    if (keys.ArrowUp || keys.KeyW) dx += 0.55;   // walking into the vista
    if (keys.ArrowDown || keys.KeyS) dx -= 0.55; // walking back toward us
    if (st.waypoint !== null && dx === 0) {
      const diff = st.waypoint - st.cam;
      if (Math.abs(diff) < 14) { st.waypoint = null; say("Waypoint reached."); }
      else dx = Math.sign(diff);
    }
    st.moving = dx !== 0 && st.mode !== "map" && st.mode !== "victory";
    if (st.moving) {
      st.cam = Math.max(0, Math.min(5200, st.cam + dx * speed * dt));
      st.heroX = 430 + Math.sin(st.time * 2.2) * 26 + dx * 34;
      collectNearShards();
      // each 1040 px of route brings the next beacon within reach
      if (st.cam > st.beacons * 1040 && st.beacons < 5) lightNextBeacon();
      if (st.aboard && st.mode === "play" && st.cam > 700) st.mode = "route";
      if (!st.aboard && st.mode === "route") st.mode = "play";
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    EV.render(ctx, st);
    requestAnimationFrame(frame);
  }

  addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.Shift = true;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
    if (frozen) return;
    if (e.code === "KeyE") {
      st.aboard = !st.aboard;
      st.mode = st.aboard ? "route" : "play";
      say(st.aboard
        ? "Aboard the Ember Skiff — she crosses the valley fast."
        : "Ashore again, on foot. The golden route continues.");
    }
    if (e.code === "KeyM" || e.code === "Escape") {
      st.mode = st.mode === "map" ? (st.aboard ? "route" : "play") : "map";
    }
    if (e.code === "KeyR") {
      const fresh = EV.newState();
      Object.assign(st, fresh, { mode: "play" });
      for (const sh of EV.SHARDS) sh.got = false;
      say("A new morning over Emberfall Vale.");
    }
    if (e.code === "Space" && st.mode !== "map") lightNextBeacon();
  });
  addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") keys.Shift = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    if (frozen) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (EV.W / r.width);
    st.waypoint = Math.max(0, Math.min(5200, st.cam + (x - st.heroX) * 3.2));
    say("Waypoint set — following your route.");
  });

  EV.render(ctx, st);
  requestAnimationFrame(frame);
})();
