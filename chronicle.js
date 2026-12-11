// World History Atlas — Modular Historical Chronicle & Active Forces Engine
// Loaded before app.js; attaches window.WHA_CHRONICLE for clean modularity.

window.WHA_CHRONICLE = (() => {
  // [y0, y1, category, title, normalDesc, detailedDesc, focusLat, focusLon, focusZoom]
  const EVENTS = [
    [-70000, -45000, "Migration",  "Out of Africa Dispersals",
      "Coastal rafts & inland corridors seed Eurasia & Sahul.",
      "Anatomically modern humans expand along the Red Sea, southern Arabian/Indian intertidal zones, and Levantine corridor, branching into early East Asian, Papuan/Sahul, and West Eurasian founder populations.",
      20.0, 56.0, 1.8],
    [-12000,  -5000, "Climate",    "Green Sahara & Neolithic Farming",
      "Anatolian farmers & Saharan pastoralists seed permanent villages.",
      "Holocene wet-phase networks span the Green Sahara while Anatolian Neolithic farmers expand dendritically across Europe and the Fertile Crescent, leaving persistent green-tinted settlement substrates.",
      31.0, 22.0, 2.2],
    [ -4500,  -2200, "Migration",  "Yamnaya Steppe & Indo-European Expansion",
      "Horse-riding pastoralists intermix with Neolithic Europe & Iran.",
      "Steppe pressure catalyzes early walled towns and large-scale state formation across the Fertile Crescent, while Yamnaya admixture blends with Neolithic farmers across Europe and Central Asia.",
      47.0, 42.0, 2.4],
    [ -2600,  -1900, "Mystery",    "Indus Valley Script & Stateless Governance?",
      "Uniform weights & zero palaces: ~65% guild federation, ~60% Dravidian.",
      "Archaeological constraints: Harappa & Mohenjo-daro show continent-wide standardized weights, bricks, and drainage with zero royal palaces or monumental tombs (~65% mercantile/civic guild federation vs ~35% oligarchic priest-kings). Indus sign-sequence entropy matches linguistic syntax (~60% Proto-Dravidian substrate vs ~25% Para-Munda).",
      27.3, 68.1, 3.2],
    [ -1650,  -1450, "Mystery",    "Minoan Linear A & Thera Eruption Chronology",
      "Radiocarbon (~1600 BCE) vs Egyptian synchronism (~1520 BCE) gap.",
      "Constraints: Undeciphered Linear A shares syllabic values with Mycenaean Linear B but encodes a non-Greek Aegean language. Thera's Minoan eruption weakened coastal fleets without immediately ending Knossos, creating the opening for Mycenaean Greek takeover (~1450 BCE).",
      35.3, 25.2, 4.0],
    [ -1220,  -1150, "Mystery",    "Late Bronze Age Systems Collapse",
      "~80% coupled systemic cascade (megadrought + tin disruption + migrations).",
      "Constraints: Pollen/speleothem records confirm a 300-year Eastern Med megadrought; Ugarit tablets show desperate grain/tin shortages right before destruction. Rather than a single 'Sea Peoples' invasion, palatial redistribution networks suffered a cascading failure across Hattusa, Mycenae, and Ugarit.",
      36.2, 32.5, 3.2],
    [   -10,     45, "Mystery",    "Historical Jesus: Constraints, Milieu & 'Misquotes' Lens",
      "Nazareth tekton near Sepphoris boom; ~75% Galilean artisan hidden years.",
      "Hard anchors (>90% consensus): Galilean Jew from Nazareth (6 km from Herod Antipas's booming Greco-Roman rebuild of Sepphoris — explaining artisan/tekton day-labor), baptized by John the Baptist (Criterion of Embarrassment), itinerant kingdom-of-God teacher/healer, Passover Temple disruption, crucified under Pontius Pilate (~30–33 CE). Hidden years (12–28 CE): ~75% Galilean artisan & synagogue milieu, ~20% Jordan-valley apocalyptic circles, <5% distant travel. Walking into Passover Jerusalem & disrupting the Temple carried near-certain lethal risk (willing confrontation). 'Book of Churchill Misquotes' lens: even where sayings are redacted, the invariant statistical signature across independent strata (parables of reversal, table-fellowship with outsiders, Aramaic Abba) tightly constrains his actual voice alongside contemporaries Philo of Alexandria, Hillel/Shammai, Qumran Essenes, and Pilate.",
      32.4, 35.3, 4.8],
    [   570,    660, "Mystery",    "Early Islam & Hijaz–Syriac Epigraphic Constraints",
      "Cross-constraining early Quranic manuscripts, epigraphy & Syriac chronicles.",
      "Constraints: Radiocarbon-dated Sana'a/Birmingham folios confirm very early 7th-c. Quranic text; Nabataean-Arabic inscriptions trace the script's northern Hijaz evolution; contemporary non-Muslim sources (Doctrina Jacobi 634 CE, Sebeos 660s) independently anchor a monotheistic Arabian prophetic movement uniting Hijaz trade tribes.",
      24.5, 39.6, 3.0],
    [   780,   1258, "Mystery",    "Was the 'House of Wisdom' a Real University?",
      "~70% royal palace library inside a wider Persian-Syriac-Arabic ecosystem.",
      "Constraints (Dimitri Gutas): Bayt al-Hikma originated as a Sasanian-style royal palace library (khizanat al-hikma) under Harun al-Rashid & al-Ma'mun, initially translating Pahlavi texts. The real engine of the Golden Age was a decentralized patronage network spanning Persian viziers (Barmakids), Gundeshapur physicians, Syriac Christian translators (Hunayn ibn Ishaq), and Khorasan polymaths (Al-Khwarizmi, Ibn Sina, Al-Biruni).",
      33.3, 44.4, 3.4],
    [   780,    920, "Mystery",    "Classic Maya Lowland Collapse",
      "Multi-year megadroughts + elite dynastic warfare + coastal shift.",
      "Constraints: Lake-sediment cores confirm severe 9th-c. droughts hitting rain-fed Peten cities (Tikal, Calakmul, Copan) whose divine-king legitimacy depended on water/rain management. Populations did not vanish — political & trade networks shifted north to coastal Yucatan (Chichen Itza).",
      17.2, -89.6, 3.6],
    [ -3000,  -1400, "Statehood",  "Bronze Age Cradles (Sumer, Egypt, Indus, Erlitou)",
      "First literate urban networks emerge along great river valleys.",
      "Cuneiform, hieroglyphs, bronze metallurgy, and long-distance tin/lapis trade establish the earliest persistent polity networks in Mesopotamia, the Nile, the Indus, and the Yellow River.",
      31.0, 52.0, 2.0],
    [ -1350,   -920, "Pulse",      "Twin-Wing Fertile Crescent → Tyre",
      "Northern Mesopotamia & Southern Nile wings power up Tyre.",
      "Golden convergent beams show Late Bronze Age capital, literacy, and maritime demand from Assyria, Babylon, Anatolia, and New Kingdom Egypt pouring into Tyre right before the 10th c. BCE Phoenician expansion.",
      32.5, 36.5, 3.0],
    [ -1000,   -600, "Expansion",  "Phoenician Mediterranean Network",
      "Alphabet & purple-dye maritime colonies link Levant to Iberia.",
      "Tyre and Sidon project coastal nodes across Cyprus, Crete, North Africa (Carthage), Sicily, and Iberia, carrying the consonantal alphabet westward.",
      35.5, 16.0, 2.5],
    [  -920,   -520, "Pulse",      "Eastern Mediterranean → Greece",
      "Egypt, Tyre, Anatolia & coastal N. Africa converge into Greece.",
      "Carthage's southern-Med input flows clockwise to Egypt, joining Levantine and Anatolian streams pouring through Ionia into Athens and powering Classical Greece.",
      36.0, 25.0, 3.0],
    [  -620,   -140, "Letters",    "Greek Polis & Hellenistic Republic of Letters",
      "Koine Greek ricochet across Miletus, Athens, Syracuse & Alexandria.",
      "Shared literary Greek creates low-friction intellectual ricochet (Thales, Plato, Aristotle, Archimedes, Euclid), culminating in the Library of Alexandria.",
      36.5, 24.5, 3.4],
    [  -380,   1500, "Letters",    "Indian Sanskrit / Prakrit / Tamil Ecumene",
      "Internal network ricochet across Uttarapatha & Dakshinapatha.",
      "Major hubs from Takshashila and Nalanda to Ujjain, Kanchipuram, and Kerala exchange grammar (Panini), zero & decimal positional math (Aryabhata, Brahmagupta), surgery, and calculus.",
      22.0, 78.5, 3.0],
    [  -330,    260, "Exchange",   "Greece ↔ India Bilateral Exchange",
      "Gandhara, Bactria & Alexandria bridge Mediterranean and South Asia.",
      "Hellenistic and Indian scholars exchange astronomy (Yavanajataka), Greco-Buddhist sculpture, and philosophical skepticism across Ai-Khanoum and Takshashila.",
      31.5, 56.0, 2.2],
    [  -320,     10, "Pulse",      "Greek World → Rome Transduction",
      "Greek, Hellenistic & Magna Graecia nodes surge directly into Rome.",
      "Rear Greek nodes light up first and shoot through Athens, triggering forward Sicilian/Magna Graecia nodes at closest approach before fading back-first as Rome powers up into an omnidirectional empire.",
      39.0, 19.0, 3.4],
    [  -220,   1600, "Letters",    "Sinosphere Civilisation-State (Wenyan)",
      "Multi-lingual China unified by script + Korea & Japan peers.",
      "Regional bands show China's internal diversity (North/Steppe, Jiangnan Wu-Yue, Chu/Shu, Lingnan) unified by Literary Chinese, exchanging paper, printing, and compass tech with Korea (Jikji metal type) and Japan.",
      32.5, 114.5, 2.8],
    [  -580,   1948, "Diaspora",   "Jewish Diaspora High-Literacy Micro-Strands",
      "Delicate indigo-silver threads trace cross-border Hebrew Responsa.",
      "Near-universal male literacy and long-distance scholarly/kinship networks link Jerusalem, Babylon (Talmud), Cairo (Geniza/Maimonides), Cordoba, Troyes (Rashi), Amsterdam, Vilnius, and New York across empires.",
      36.0, 24.0, 2.3],
    [   100,    880, "Exchange",   "India ↔ China Buddhist & Scientific Exchange",
      "Overland Silk Road & maritime links carry sutras, math & paper.",
      "Monk-scholars like Faxian, Kumarajiva, and Xuanzang translate thousands of Sanskrit texts at Dunhuang and Chang'an while exchanging Indian astronomy/medicine with Chinese papermaking and silk.",
      29.0, 89.0, 1.9],
    [   250,   1120, "Pulse",      "Indianization of Southeast Asia",
      "South & East Indian nodes project script, law & architecture east.",
      "Maritime saffron-gold beams carry Sanskrit/Pallava script, Hindu-Buddhist statecraft, and temple architecture into Srivijaya, Angkor, and Java.",
      12.0, 93.0, 2.4],
    [   670,   1180, "Pulse",      "Islamic Golden Age & House of Wisdom",
      "China (red), India (gold) & Byzantium (purple) converge on Baghdad.",
      "Starting in Umayyad Damascus and peaking in Abbasid Baghdad, every producing hub across China, India, and Byzantium fires polity-colored beams into the Translation Movement (Al-Jabr, Optics, Ibn Sina).",
      32.0, 56.0, 1.9],
    [   700,   1450, "Letters",    "Japan & Korea: Heian Court, Tatara Steel, Jikji & Zen–Shinto",
      "Multi-node exchange across Kyoto, Nara, Dazaifu, Izumo, Gyeongju, Gaeseong & Hangzhou.",
      "By 850 CE Japan & Korea are deeply urbanized: Heian-kyo (Kyoto ~150k), Nara monasteries, Dazaifu diplomatic port, Izumo tatara high-carbon steel furnaces, Taga-jo/Emishi frontier, and Ryukyu/Balhae maritime embassies; Korea's Gyeongju, Jang Bogo's Cheonghaejin maritime trade empire, and Goryeo's Gaeseong (Tripitaka Koreana & Jikji 1377 metal movable type). Direct Tang/Song Chan exchanges (Saicho, Kukai, Eisai, Dogen at Hangzhou/Tiantai) drive Japanese Zen–Shinto synthesis.",
      35.5, 132.5, 3.6],
    [  1240,   1440, "Mystery",    "Aotearoa / Māori Multiple-Waka Settlement & Rēkohu Waka",
      "Bayesian model: 7–16 waka (median 11), 72% Society/Cooks, 81% early two-way voyaging.",
      "Monte Carlo constraints (12k runs; C14 + mtDNA/nuclear Ne + Wairau Bar Society-Islands basalt + Mayor Island obsidian on abandoned Raoul Island/Rangitahua waypoint): mass coordinated settlement (1250–1320 CE) required ~7–16+ double-hulled waka (corroborating multiple named iwi waka oral histories, not a single drift canoe). Primary drivers: ~43% chiefly competition/warfare losses, ~36% deliberate scouting & ENSO wind windows, ~20% resource pull. Early two-way voyaging (~81% prob.) ceased by ~1450 CE as Rangitahua & Norfolk waypoints were abandoned. The composite ocean-going waka excavated at Tupuangi Beach, Pitt Island (Rekohu/Chathams) reinforces sophisticated early East Polynesian multi-piece canoe engineering.",
      -38.5, 175.5, 3.4],
    [  1450,   1820, "Expansion",  "Te Ao Māori Classic Pā Era, Southward Pump & Nunuku's Law",
      "5,000+ fortified pā, Cook Strait Southward Pump & Moriori pacifism on Rēkohu.",
      "Moa extinction + Little Ice Age cooling + kumara intensification in the warm North Island drive territorial competition, fortified pā networks, and the 'Southward Pump' across Cook Strait (Waitaha → Kāti Māmoe → Ngāi Tahu, absorbing & displacing predecessors southward). Conversely, on isolated Rēkohu (Chatham Islands), Moriori codify Nunuku's Law prohibiting lethal warfare to prevent demographic collapse.",
      -41.2, 174.2, 3.8],
    [ -2200,   1788, "Exchange",   "Aboriginal Australian Songlines & Continental Trade",
      "60,000-yr Songlines link Kimberley pearl shell, Pituri, Mt William axes & Budj Bim.",
      "Trans-continental songline trade corridors move Kimberley baler/pearl shell, Pituri, ochre, and Mt William (Wil-im-ee Moor-ring) greenstone hatchets across thousands of kilometers alongside Budj Bim's 6,600-year stone-channel eel aquaculture.",
      -26.5, 136.0, 2.2],
    [   950,   1770, "Letters",    "Mississippian, Haudenosaunee & Andean Qhapaq Ñan Networks",
      "Cahokia, Iroquois Great Law of Peace & 40,000-km Andean highway.",
      "Indigenous Americas sustain vast continental exchange: Cahokia's Mississippian mounds feeding into the Haudenosaunee (Iroquois) Great Law of Peace confederacy in the northeast, and the 40,000-km Andean Qhapaq Ñan linking Quito, Cusco, Tiwanaku, and Chile.",
      20.0, -82.0, 1.8],
    [  1345,   1355, "Pandemic",   "Black Death (Yersinia pestis)",
      "Plague sweeps Silk Road & Mediterranean trade arteries.",
      "Spreading from Central Asia through Caffa and Genoese maritime lanes, the Black Death reshapes Eurasian labor markets, wages, and institutional resilience.",
      41.0, 20.0, 2.4],
    [  1380,   1570, "Pulse",      "Byzantine & Al-Andalus → Renaissance",
      "Greek scholars & Toledo translations pour into Florence & Venice.",
      "Fleeing Byzantine scholars and Iberian Latin translations converge onto Florence and Venice, igniting Renaissance humanism, perspective, and classical revival.",
      42.0, 16.0, 3.2],
    [  1495,   1660, "Chokepoint", "Portuguese Cape Route Drains Silk Road",
      "Oceanic bypass around Africa siphons trade out of Middle East.",
      "A bright cyan-gold oceanic wavefront sweeps from Malacca and Goa around the Cape of Good Hope to Lisbon while the overland Silk Road dims and drains southward.",
      8.0, 38.0, 1.6],
    [  1520,   1780, "Letters",    "European Republic of Letters",
      "Print & Latin correspondence converge onto Paris, Leiden & London.",
      "Internal network ricochet across Europe culminates in Galileo, Descartes, Kepler, Huygens, and Newton converging onto the Paris–Leiden–London scientific axis.",
      49.0, 6.0, 3.2],
    [  1835,   1952, "Hegemony",   "British Empire Zenith & Suez Chokepoint",
      "Colonial tentacles siphon through Aden, Suez & Gibraltar → London.",
      "Imperial sea-lanes channel Indian, Asian, and African resources through the Suez chokepoint into London, while London projects capital westward across the Atlantic to New York.",
      28.0, 20.0, 1.6],
    [  1935,   2025, "Balance",    "North Atlantic Metapolity & Rimland Flanks",
      "Blazing London ↔ NYC spine projects to Israel & Japan.",
      "As British colonial tentacles weaken, a bright transatlantic core radiates into the Americas and Eurasia while projecting maritime force into Israel and Japan, balanced by Moscow during the Cold War (1946–1991).",
      38.0, -24.0, 1.6],
  ];

  const BADGE_COLORS = {
    Migration: "#86efac", Climate: "#6ee7b7", Statehood: "#fde68a",
    Pulse: "#93c5fd", Expansion: "#fcd34d", Letters: "#c4b5fd",
    Exchange: "#fdba74", Diaspora: "#bfdbfe", Chokepoint: "#67e8f9",
    Hegemony: "#fca5a5", Balance: "#93c5fd", Pandemic: "#f87171", Mystery: "#e879f9",
  };

  const fmtY = (y) => (y < 0 ? `${Math.abs(y)} BCE` : `${y} CE`);

  function renderInto(app, el, titleEl, modeOverride = null) {
    if (!el) return;
    const mode = modeOverride || app.mode || "polities";
    const yr = mode === "sim" && app.sim ? app.sim.year : (mode === "plague" && app.world?.plague ? app.world.plague.years[app.timeIdx] || 1348 : app.getCurrentYear());
    const verb = app.chronicleVerbosity || "normal";
    if (titleEl) {
      titleEl.textContent = mode === "plague" ? "PLAGUE CHRONICLE" : (mode === "sim" ? "BRANCH CHRONICLE" : "CHRONICLE & FORCES");
    }

    const active = EVENTS.filter((e) => yr >= e[0] && yr <= e[1]);
    let html = "";
    if (mode === "plague") {
      html += `<div style="margin-bottom:6px;padding:6px 7px;border-radius:6px;background:rgba(48,14,18,0.65);border-left:2.5px solid #f87171;">
        <div style="font-size:9px;font-weight:700;color:#fca5a5;text-transform:uppercase;">Active Simulation · ${fmtY(yr)}</div>
        <div style="font-size:11px;font-weight:650;color:#fef2f2;margin-top:1px;">Black Death Diffusion Along Trade Arteries</div>
        <div style="font-size:10px;color:#fecaca;margin-top:2px;line-height:1.35;">Transmission propagates strictly along historical maritime &amp; overland corridors. Click any city to inspect mortality &amp; lineage.</div>
      </div>`;
    } else if (mode === "sim" && app.sim) {
      html += `<div style="margin-bottom:6px;padding:6px 7px;border-radius:6px;background:rgba(12,38,34,0.65);border-left:2.5px solid #34d399;">
        <div style="font-size:9px;font-weight:700;color:#6ee7b7;text-transform:uppercase;">Counterfactual Branch · ${fmtY(yr)}*</div>
        <div style="font-size:11px;font-weight:650;color:#ecfdf5;margin-top:1px;">Divergent History Sandbox</div>
        <div style="font-size:10px;color:#a7f3d0;margin-top:2px;line-height:1.35;">Polities compete along the canonical trade network using lineage dynamics. Click any polity to perturb or inspect.</div>
      </div>`;
    }

    if (!active.length) {
      html += `<div style="opacity:0.75;font-size:11px;">Scrub or press Play to watch civilisational networks, migrations, and knowledge pulses unfold. Hover any city to inspect it.</div>`;
    } else {
      for (let i = 0; i < active.length; i++) {
        const [y0, y1, cat, title, normTxt, detTxt, fLat, fLon, fZoom] = active[i];
        const bc = BADGE_COLORS[cat] || "#cbd5e1";
        html += `<div class="chronicle-card" data-lat="${fLat}" data-lon="${fLon}" data-zoom="${fZoom}" title="Click to fly camera to this theater" style="margin-bottom:6px;padding:5px 7px;border-radius:6px;background:rgba(15,23,36,0.65);border-left:2.5px solid ${bc};cursor:pointer;transition:background 0.15s;">`;
        html += `<div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">`;
        html += `<span style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;color:${bc};">${cat}</span>`;
        html += `<span style="font-size:9px;color:#94a3b8;">${fmtY(y0)} – ${fmtY(y1)} ⌖</span>`;
        html += `</div>`;
        html += `<div style="font-size:11px;font-weight:650;color:#f1f5f9;margin-top:1px;">${title}</div>`;
        if (verb === "normal") {
          html += `<div style="font-size:10px;color:#cbd5e1;margin-top:2px;line-height:1.35;">${normTxt}</div>`;
        } else if (verb === "detailed") {
          html += `<div style="font-size:10px;color:#cbd5e1;margin-top:3px;line-height:1.4;">${detTxt}</div>`;
        }
        html += `</div>`;
      }
    }
    el.innerHTML = html;

    // Bind interactive click-to-fly-to camera on every Chronicle card!
    el.querySelectorAll(".chronicle-card").forEach((card) => {
      card.addEventListener("mouseenter", () => { card.style.background = "rgba(30,44,68,0.82)"; });
      card.addEventListener("mouseleave", () => { card.style.background = "rgba(15,23,36,0.65)"; });
      card.addEventListener("click", () => {
        const lat = parseFloat(card.dataset.lat);
        const lon = parseFloat(card.dataset.lon);
        const zoom = parseFloat(card.dataset.zoom);
        if (Number.isFinite(lat) && Number.isFinite(lon)) {
          app.globeLat = lat;
          app.globeLon = lon;
          if (app.world?.grid) {
            const g = app.world.grid;
            app.camX = (lon - g.lon0) / (g.lon1 - g.lon0);
            app.camY = 1.0 - (lat - g.lat0) / (g.lat1 - g.lat0);
          }
          if (Number.isFinite(zoom)) app.zoom = zoom;
          app.staticFrameKey = null;
          app.dirty = true;
          app.render();
        }
      });
    });
  }

  return { EVENTS, renderInto };
})();
