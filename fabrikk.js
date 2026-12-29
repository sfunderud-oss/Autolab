(() => {
  "use strict";

  const stations = [
    {id:"maal", name:"Målestasjon", code:"PT-101", x:21, y:61, task:"Kontroller målekjeden", note:"Følg signalet fra instrumentet til den viste prosessverdien.", url:"maaleteknikk.html#kapittel-1"},
    {id:"motor", name:"Motoranlegg", code:"M-201", x:20, y:39, task:"Undersøk motordriften", note:"Finn sammenhengen mellom motorens last, strøm og vern.", url:"motorvern.html#kapittel-1"},
    {id:"driv", name:"Transport- og drivsystem", code:"CV-301", x:47, y:68, task:"Prøv transportdriften", note:"Undersøk hvordan valg av omformer påvirker driften.", url:"frekvens.html#kapittel-1"},
    {id:"prosess", name:"Prosessanlegg", code:"TC-401", x:51, y:27, task:"Stabiliser prosessen", note:"Lasten varierer. Sammenlign to regulatorforsøk og sett anlegget i stabil drift.", url:"prosess.html?oppdrag=pid#kapittel-3"},
    {id:"system", name:"Kontrollrom", code:"HMI-501", x:80, y:46, task:"Følg signalet til kontrollrommet", note:"Undersøk hvordan målinger, styring og operatørbildet henger sammen.", url:"systemer.html#kapittel-1"}
  ];

  // Hver driftsmelding bruker fagbegrepene fra stasjonen og gir en ny variant etter idriftsetting.
  const checks = {
    maal: [
      ["PT-101 har måleområde 2–12 bar. Hvilket spenn skal stå i overleveringen?", ["10 bar", "12 bar"], 0, "Målespennet er øvre grense minus nedre grense."],
      ["Displayet viser 100 % ved 8 bar. Referansen viser 8 bar og området er 0–16 bar. Hva undersøker du først?", ["Prosesspumpens kapasitet", "Skaleringen i signalkjeden"], 1, "Sammenlign råsignalet og displayets skalering. 8 bar tilsvarer midten av dette området."]
    ],
    motor: [
      ["En motor skal settes i drift. Hvor finner du merkestrømmen for aktuell spenning og kobling?", ["På motorens merkeskilt", "På transportbåndets hastighetsskilt"], 0, "Les merkedata for riktig spenning og kobling før du vurderer vern."],
      ["Motorstrømmen stiger når båndet fylles. Hvilken observasjon hjelper deg å skille lastendring fra en vedvarende feil?", ["Fargen på startknappen", "Strømmen ved kjent last før og etter endringen"], 1, "Sammenlign under kjente driftsforhold og kontroller mot dokumenterte merkedata."]
    ],
    driv: [
      ["Tappelinjen trenger lavere båndhastighet. Hva bør du undersøke i omformersimulatoren?", ["Motorens lakkfarge", "Responsen når frekvensreferansen reduseres"], 1, "En lavere utgangsfrekvens gir lavere synkront turtall. Kontroller lastens faktiske respons."],
      ["Frekvensreferansen hopper opp, men utgangsfrekvensen øker gradvis. Hva undersøker du?", ["Akselerasjonsrampen", "Tankens måleområde"], 0, "Sammenlign referanse og utgang over tid før du vurderer rampen."]
    ],
    system: [
      ["Flaskesensoren skifter tilstand, men sekvensen går ikke videre. Hvor bør du følge signalet først?", ["Fra sensoren til PLS-inngangen", "Direkte til rapportarket"], 0, "Sjekk om styresystemet mottar feltendringen før du undersøker sekvensbetingelsene."],
      ["Prosessverdien står stille på HMI. En lokal måler endrer seg. Hva bør du undersøke?", ["Øk børverdien", "Kontroller tidsstempel, datakvalitet og signalvei"], 1, "En gammel verdi kan se gyldig ut. Kontroller forbindelsen før prosessen justeres."]
    ]
  };

  function showCheck(root, station) {
    const box = root.querySelector(".fab-check");
    box.replaceChildren();
    box.hidden = !checks[station.id];
    if (box.hidden) return;
    const [question, options, answer, feedback] = checks[station.id][Number(running(station.id))];
    const title = document.createElement("summary");
    title.textContent = running(station.id) ? "Prøv en ny driftsfeil" : "Undersøk driftsmeldingen";
    const prompt = document.createElement("p");
    prompt.textContent = question;
    const result = document.createElement("p");
    result.setAttribute("role", "status");
    box.append(title, prompt);
    options.forEach((option, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = option;
      button.addEventListener("click", () => {
        result.textContent = (index === answer ? "Riktig vurdering. " : "Prøv igjen. ") + feedback;
      });
      box.append(button);
    });
    box.append(result);
  }

  const badges = {
    maal: "Måleteknikk · grunnlag",
    motor: "Motor og vern · grunnlag",
    driv: "Frekvensdrift · grunnlag",
    prosess: "Prosessregulering · stabil lastrespons",
    system: "Systemforståelse · signalvei"
  };
  const commissioningOrder = ["prosess", "maal", "motor", "driv", "system"];
  function nextStation() { return commissioningOrder.find(id => !running(id)); }

  let selected = "prosess";
  let settings = {};
  let mounted;
  function running(id) { return settings.stations?.[id] === "running"; }

  function inspect(root, id) {
    const station = stations.find(item => item.id === id);
    selected = id;
    root.querySelectorAll("[data-station]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.station === id));
    });
    root.querySelector(".fab-tag").textContent = station.code;
    root.querySelector(".fab-title").textContent = station.name;
    root.querySelector(".fab-state").textContent = running(id) ? "I drift" : "Klar for oppdrag";
    root.querySelector(".fab-task").textContent = station.task;
    root.querySelector(".fab-note").textContent = running(id)
      ? "Kompetansemerke oppnådd: " + badges[id] + ". Du kan besøke stasjonen igjen og øve videre."
      : station.note + (id === "prosess" ? "" : " Ta mestringstesten i kapittel 1. Minst 80 % riktige svar setter stasjonen i drift.");
    root.querySelector(".fab-order .fab-kicker").textContent = running(id) ? "Arbeidsprøve fullført" : "Arbeidsordre";
    const link = root.querySelector(".fab-action");
    showCheck(root, station);
    link.href = station.url;
    link.textContent = id === "prosess" ? "Åpne PID-oppdrag →" : "Åpne fagmodul →";
  }

  function mount(root) {
    root.innerHTML = `<div class="fab-head"><div><h2>Min fabrikk</h2></div><button type="button" class="tp-map">Fabrikkart ↓</button><div class="fab-metrics"><span class="fab-count"></span><span class="fab-xp"></span></div></div>
    <div class="tappeverk" role="region" aria-label="Tappeverket"></div>
    <div class="fab-grid"><div class="fab-map"><img src="fabrikk.webp" width="1500" height="1000" alt="Isometrisk fabrikk med måleinstrumenter foran til venstre, motor bak, transportbånd i front, tanker i midten og kontrollrom til høyre."><div class="fab-layer"></div></div>
    <div class="fab-console" aria-live="polite"><div class="fab-top"><span class="fab-tag"></span><span class="fab-state"></span></div><h3 class="fab-title"></h3><div class="fab-order"><span class="fab-kicker">Arbeidsordre</span><h4 class="fab-task"></h4><p class="fab-note"></p></div><details class="fab-check"></details><a class="fab-action"></a></div></div>
    <div class="fab-log" role="status"><span class="fab-kicker">Driftsmelding</span><span class="fab-message"></span><button class="fab-next" type="button">Neste oppdrag →</button></div>
    <div class="fab-stations" aria-label="Velg område"></div><div class="fab-shift"></div><details class="fab-badges"><summary>Mine kompetansemerker</summary><ul></ul></details>`;
    root.querySelector(".tp-map").onclick = () => {
      root.querySelector('.fab-pin[aria-pressed="true"]').focus({preventScroll:true});
      root.querySelector(".fab-grid").scrollIntoView({block:"start"});
    };
    const layer = root.querySelector(".fab-layer");
    for (const station of stations) {
      const point = document.createElement("button");
      point.type = "button";
      point.className = "fab-pin";
      point.style.left = station.x + "%";
      point.style.top = station.y + "%";
      point.dataset.station = station.id;
      point.setAttribute("aria-label", "Undersøk " + station.name);
      point.innerHTML = '<span aria-hidden="true">+</span>';
      layer.append(point);
      const entry = document.createElement("button");
      entry.type = "button";
      entry.dataset.station = station.id;
      entry.className = "fab-entry";
      entry.innerHTML = '<span class="fab-entry-code"></span><strong></strong><small></small>';
      entry.firstElementChild.textContent = station.code;
      entry.querySelector("strong").textContent = station.name;
      root.querySelector(".fab-stations").append(entry);
      const effect = document.createElement("i");
      effect.className = "fab-machine machine-" + station.id;
      effect.setAttribute("aria-hidden","true");
      layer.append(effect);
    }
    root.querySelector(".fab-next").addEventListener("click", () => {
      const id = nextStation();
      if (!id) return;
      inspect(root, id);
      root.querySelector(".fab-action").focus();
    });
    root.addEventListener("click", event => {
      const button = event.target.closest("button[data-station]");
      if (!button || !root.contains(button)) return;
      inspect(root, button.dataset.station);
      root.dispatchEvent(new CustomEvent("autolab:station", {bubbles:true, detail:{id:selected}}));
    });
    mounted = root;
  }

  function render(state = {}, ticket) {
    const root = document.getElementById("fabrikk");
    if (!root) return;
    const fresh = mounted !== root || Object.keys(settings.stations || {}).every(id => !running(id));
    settings = state;
    if (fresh || running(selected)) selected = nextStation() || selected;
    if (mounted !== root) mount(root);
    root.hidden = false;
    root.querySelector(".fab-count").textContent = stations.filter(s => running(s.id)).length + " / 5 i drift";
    root.querySelector(".fab-xp").textContent = ["Nivå " + (Number(state.level) || 1), (Number(state.xp) || 0) + " XP"].filter(Boolean).join(" · ");
    for (const station of stations) {
      const active = running(station.id);
      root.querySelector(".machine-" + station.id).hidden = !active;
      root.querySelectorAll('[data-station="'+station.id+'"]').forEach(el => el.classList.toggle("is-running",active));
      root.querySelector('.fab-entry[data-station="'+station.id+'"] small').textContent = active ? "I drift" : "Venter på oppdrag";
    }
    const next = stations.find(station => station.id === nextStation());
    root.querySelector(".fab-next").hidden = !next;
    root.querySelector(".fab-message").textContent = !next ? "Produksjonslinjen er i drift. Alle fem stasjoner er satt i gang."
      : next.id === "prosess" ? "Lastvariasjon på TC-401. Kontroller reguleringen."
      : "Neste idriftsetting: " + next.name + ". " + next.task + ".";
    const list = root.querySelector(".fab-badges ul");
    list.replaceChildren();
    const earned = stations.filter(station => running(station.id));
    for (const label of earned.length ? earned.map(station => badges[station.id]) : ["Fullfør et fagoppdrag for å få ditt første kompetansemerke."]) {
      const item = document.createElement("li");
      item.textContent = label;
      list.append(item);
    }
    inspect(root, selected);
    AutoLabTapping.render(root.querySelector(".tappeverk"), ticket);
    AutoLabSkift.render(root.querySelector(".fab-shift"), id => inspect(root, id));
  }
  window.AutoLabFabrikk = {render};
})();
